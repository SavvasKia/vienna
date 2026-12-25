"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { DAYS, decComma, eur, sql } from "./db";
import { auditStmt, diffs, type Change } from "./audit";
import type { Role } from "./auth";
import { requireAdmin } from "./session";

const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const n = (fd: FormData, k: string) => Number(String(fd.get(k) ?? "0").replace(",", ".")) || 0;
const done = () => revalidatePath("/", "layout");
const iconOf = (fd: FormData) => s(fd, "icon_custom") || s(fd, "icon") || "📦";
const days = (d: number[]) => d.map((i) => DAYS[i]).join(" · ") || "—";

/** Invariant: an item with offers has one main offer. Promotes the cheapest where none is set. */
const fixMains = () => sql`update offers set is_main = true where id in (
  select distinct on (x.item_id) x.id from offers x
  where not exists (select 1 from offers y where y.item_id = x.item_id and y.is_main)
  order by x.item_id, x.price)`;

export async function addCategory(fd: FormData) {
  const actor = await requireAdmin();
  const name = s(fd, "name");
  if (!name) return;
  const icon = iconOf(fd);
  await sql`with n as (insert into categories(name, icon) values (${name}, ${icon}) returning id)
    insert into audit_log(actor, action, entity, entity_id, label, changes)
    select ${actor}, 'category.add', 'category', n.id, ${name}, ${JSON.stringify([{ f: "Εικονίδιο", to: icon }])}::jsonb from n`;
  done();
}
export async function renameCategory(fd: FormData) {
  const actor = await requireAdmin();
  const id = n(fd, "id"), name = s(fd, "name"), icon = iconOf(fd);
  if (!name) return;
  const [old] = await sql`select name, icon from categories where id = ${id}`;
  if (!old) return;
  const changes = diffs([["Όνομα", old.name, name], ["Εικονίδιο", old.icon, icon]]);
  await sql.transaction([
    sql`update categories set name = ${name}, icon = ${icon} where id = ${id}`,
    ...(changes.length ? [auditStmt(actor, { action: "category.update", entity: "category", id, label: old.name, changes })] : []),
  ]);
  done();
}
export async function deleteCategory(fd: FormData) {
  const actor = await requireAdmin();
  const id = n(fd, "id");
  const [old] = await sql`select c.name, (select count(*)::int from items where category_id = c.id) as items from categories c where c.id = ${id}`;
  if (old) {
    await sql.transaction([
      sql`delete from categories where id = ${id}`,
      auditStmt(actor, { action: "category.delete", entity: "category", id, label: old.name, changes: [{ f: "Υλικά που διαγράφηκαν", from: String(old.items), to: "0" }] }),
    ]);
  }
  done();
  redirect("/");
}

export async function addItem(fd: FormData) {
  const actor = await requireAdmin();
  const name = s(fd, "name");
  if (!name) return;
  const unit = s(fd, "unit") || "κιλό";
  const [{ id }] = await sql`with n as (insert into items(category_id, name, unit) values (${n(fd, "category_id")}, ${name}, ${unit}) returning id),
    l as (insert into audit_log(actor, action, entity, entity_id, label, changes)
      select ${actor}, 'item.add', 'item', n.id, ${name}, ${JSON.stringify([{ f: "Μονάδα", to: unit }])}::jsonb from n)
    select id from n`;
  done();
  redirect(`/i/${id}`);
}
export async function deleteItem(fd: FormData) {
  const actor = await requireAdmin();
  const id = n(fd, "id");
  const [old] = await sql`select name, category_id from items where id = ${id}`;
  if (old) {
    await sql.transaction([sql`delete from items where id = ${id}`, auditStmt(actor, { action: "item.delete", entity: "item", id, label: old.name })]);
  }
  done();
  redirect(old ? `/c/${old.category_id}` : "/");
}

/** Saves the item form and its offers in one transaction; `intent` may also add or remove an offer. */
export async function saveItem(fd: FormData) {
  const actor = await requireAdmin();
  const id = n(fd, "id");
  const intent = s(fd, "intent");
  const mainId = n(fd, "main");
  const name = s(fd, "name") || "Υλικό", unit = s(fd, "unit") || "κιλό", note = s(fd, "note");

  const [[old], oldOffers, sups] = await Promise.all([
    sql`select name, unit, note from items where id = ${id}`,
    sql`select o.id, o.supplier_id, s.name as sname, o.price::float8 as price, o.days, o.note, o.is_main
      from offers o join suppliers s on s.id = o.supplier_id where o.item_id = ${id}`,
    sql`select id, name from suppliers`,
  ]);
  if (!old) return;
  const supName = new Map((sups as { id: number; name: string }[]).map((x) => [x.id, x.name]));
  type O = { id: number; supplier_id: number; sname: string; price: number; days: number[]; note: string; is_main: boolean };
  const offers = oldOffers as O[];

  const changes = diffs([["Όνομα", old.name, name], ["Μονάδα", old.unit, unit], ["Σημείωση", old.note || "—", note || "—"]]);
  const stmts = [sql`update items set name = ${name}, unit = ${unit}, note = ${note} where id = ${id}`];
  for (const oid of fd.getAll("oid").map(Number).filter(Number.isInteger)) {
    const price = n(fd, `p_${oid}`), supplier = n(fd, `s_${oid}`), d = fd.getAll(`d_${oid}`).map(Number), on = s(fd, `n_${oid}`);
    stmts.push(sql`update offers set supplier_id = ${supplier}, price = ${price},
      days = ${d}, note = ${on} where id = ${oid} and item_id = ${id}`);
    const o = offers.find((x) => x.id === oid);
    if (o) changes.push(...diffs([
      [`Προμηθευτής (${o.sname})`, o.sname, supName.get(supplier) ?? o.sname],
      [`Τιμή (${o.sname})`, eur(o.price), eur(price)],
      [`Ημέρες (${o.sname})`, days(o.days), days(d)],
      [`Σημείωση (${o.sname})`, o.note || "—", on || "—"],
    ]));
  }
  if (mainId) {
    stmts.push(sql`update offers set is_main = (id = ${mainId}) where item_id = ${id}`);
    const prev = offers.find((x) => x.is_main), next = offers.find((x) => x.id === mainId);
    if (next && prev?.id !== mainId) changes.push({ f: "Κύριος προμηθευτής", from: prev?.sname ?? "—", to: next.sname });
  }
  if (intent.startsWith("rm:")) {
    const gone = offers.find((x) => x.id === Number(intent.slice(3)));
    stmts.push(sql`delete from offers where id = ${Number(intent.slice(3))} and item_id = ${id}`);
    if (gone) changes.push({ f: "Αφαίρεση προμηθευτή", from: gone.sname, to: "—" });
  }
  const addAt = intent === "add"
    ? stmts.push(sql`insert into offers(item_id, supplier_id) select ${id}, s.id from suppliers s
        where s.id not in (select supplier_id from offers where item_id = ${id}) order by s.name limit 1 on conflict do nothing returning id`) - 1
    : -1;
  stmts.push(fixMains());
  if (addAt >= 0) changes.push({ f: "Νέος προμηθευτής", from: "—", to: "προστέθηκε προσφορά" });
  if (changes.length) stmts.push(auditStmt(actor, { action: "item.update", entity: "item", id, label: old.name, changes }));

  let res;
  try {
    res = await sql.transaction(stmts);
  } catch (e) {
    if ((e as { code?: string }).code === "23505") redirect(`/i/${id}?dup=1`); // same supplier chosen twice
    throw e;
  }
  done();
  if (addAt >= 0 && res[addAt].length === 0) redirect("/suppliers"); // no free supplier to add
  if (fd.get("dup")) redirect(`/i/${id}`); // drop the duplicate-supplier warning from the URL
}

export async function addSupplier(fd: FormData) {
  const actor = await requireAdmin();
  const name = s(fd, "name"), mobile = s(fd, "mobile"), email = s(fd, "email");
  if (!name) return;
  const changes: Change[] = [];
  if (mobile) changes.push({ f: "Κινητό", to: mobile });
  if (email) changes.push({ f: "Email", to: email });
  await sql`with n as (insert into suppliers(name, mobile, email) values (${name}, ${mobile}, ${email}) returning id)
    insert into audit_log(actor, action, entity, entity_id, label, changes)
    select ${actor}, 'supplier.add', 'supplier', n.id, ${name}, ${JSON.stringify(changes)}::jsonb from n`;
  done();
}
export async function updateSupplier(fd: FormData) {
  const actor = await requireAdmin();
  const id = n(fd, "id"), name = s(fd, "name"), mobile = s(fd, "mobile"), email = s(fd, "email"), notes = s(fd, "notes");
  if (!name) return;
  const [old] = await sql`select name, mobile, email, notes from suppliers where id = ${id}`;
  if (!old) return;
  const changes = diffs([["Όνομα", old.name, name], ["Κινητό", old.mobile || "—", mobile || "—"], ["Email", old.email || "—", email || "—"], ["Σημειώσεις", old.notes || "—", notes || "—"]]);
  await sql.transaction([
    sql`update suppliers set name = ${name}, mobile = ${mobile}, email = ${email}, notes = ${notes} where id = ${id}`,
    ...(changes.length ? [auditStmt(actor, { action: "supplier.update", entity: "supplier", id, label: old.name, changes })] : []),
  ]);
  done();
}
export async function deleteSupplier(fd: FormData) {
  const actor = await requireAdmin();
  const id = n(fd, "id");
  const [old] = await sql`select s.name, coalesce(array_agg(i.name order by i.name) filter (where i.id is not null), '{}') as items
    from suppliers s left join offers o on o.supplier_id = s.id left join items i on i.id = o.item_id where s.id = ${id} group by s.id`;
  if (old) {
    await sql.transaction([ // offers cascade
      sql`delete from suppliers where id = ${id}`,
      fixMains(),
      auditStmt(actor, { action: "supplier.delete", entity: "supplier", id, label: old.name, changes: (old.items as string[]).length ? [{ f: "Αφαιρέθηκε από υλικά", from: (old.items as string[]).join(", "), to: "—" }] : [] }),
    ]);
  }
  done();
  redirect("/suppliers");
}

/** Cart log row for one item. Quantity tweaks within 10 minutes fold into one row instead of one per click. */
async function cartAudit(actor: Role, item: number, label: string, from: number | null, to: number): Promise<() => ReturnType<typeof sql>> {
  const q = (v: number) => decComma(v);
  if (to <= 0) return () => auditStmt(actor, { action: "cart.remove", entity: "item", id: item, label, changes: [{ f: "Ποσότητα", from: q(from ?? 0), to: "0" }] });
  if (from === null) return () => auditStmt(actor, { action: "cart.add", entity: "item", id: item, label, changes: [{ f: "Ποσότητα", to: q(to) }] });
  const [recent] = await sql`select id, changes->0->>'from' as first from audit_log
    where action = 'cart.qty' and entity = 'item' and entity_id = ${item} and actor = ${actor} and at > now() - interval '10 minutes' order by id desc limit 1`;
  if (!recent) return () => auditStmt(actor, { action: "cart.qty", entity: "item", id: item, label, changes: [{ f: "Ποσότητα", from: q(from), to: q(to) }] });
  const merged = JSON.stringify([{ f: "Ποσότητα", from: recent.first, to: q(to) }]);
  return () => sql`update audit_log set changes = ${merged}::jsonb, at = now() where id = ${recent.id}`;
}
const cartState = async (item: number) => {
  const [r] = await sql`select i.name, c.qty::float8 as qty from items i left join cart c on c.item_id = i.id where i.id = ${item}`;
  return r as { name: string; qty: number | null } | undefined;
};

export async function addToCart(fd: FormData) {
  const actor = await requireAdmin();
  const item = n(fd, "item_id");
  const cur = await cartState(item);
  if (!cur) return;
  await sql.transaction([
    sql`insert into cart(item_id, qty) values (${item}, 1) on conflict (item_id) do update set qty = cart.qty + 1`,
    (await cartAudit(actor, item, cur.name, cur.qty, (cur.qty ?? 0) + 1))(),
  ]);
  done();
}
/** Sets a quantity; 0 or less removes the line. */
export async function setQty(fd: FormData) {
  const actor = await requireAdmin();
  const item = n(fd, "item_id");
  const q = n(fd, "qty");
  const cur = await cartState(item);
  if (!cur || cur.qty === null) return; // not on the list: nothing to change
  const log = cur.qty === q ? [] : [(await cartAudit(actor, item, cur.name, cur.qty, q))()];
  await sql.transaction([
    q <= 0 ? sql`delete from cart where item_id = ${item}` : sql`update cart set qty = ${q} where item_id = ${item}`,
    ...log,
  ]);
  done();
}
export async function bumpQty(fd: FormData) {
  const actor = await requireAdmin();
  const item = n(fd, "item_id");
  const cur = await cartState(item);
  if (!cur || cur.qty === null) return;
  await sql.transaction([
    sql`update cart set qty = qty + ${n(fd, "delta")} where item_id = ${item}`,
    sql`delete from cart where item_id = ${item} and qty <= 0`,
    (await cartAudit(actor, item, cur.name, cur.qty, cur.qty + n(fd, "delta")))(),
  ]);
  done();
}
export async function clearCart() {
  const actor = await requireAdmin();
  const [{ count }] = await sql`select count(*)::int as count from cart`;
  await sql.transaction([
    sql`delete from cart`,
    ...(count ? [auditStmt(actor, { action: "cart.clear", entity: "cart", label: "Λίστα αγορών", changes: [{ f: "Υλικά", from: String(count), to: "0" }] })] : []),
  ]);
  done();
}
