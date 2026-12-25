"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { sql } from "./db";

const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const n = (fd: FormData, k: string) => Number(String(fd.get(k) ?? "0").replace(",", ".")) || 0;
const done = () => revalidatePath("/", "layout");
const iconOf = (fd: FormData) => s(fd, "icon_custom") || s(fd, "icon") || "📦";

/** Invariant: an item with offers has one main offer. Promotes the cheapest where none is set. */
const fixMains = () => sql`update offers set is_main = true where id in (
  select distinct on (x.item_id) x.id from offers x
  where not exists (select 1 from offers y where y.item_id = x.item_id and y.is_main)
  order by x.item_id, x.price)`;

export async function addCategory(fd: FormData) {
  const name = s(fd, "name");
  if (!name) return;
  await sql`insert into categories(name, icon) values (${name}, ${iconOf(fd)})`;
  done();
}
export async function renameCategory(fd: FormData) {
  if (!s(fd, "name")) return;
  await sql`update categories set name = ${s(fd, "name")}, icon = ${iconOf(fd)} where id = ${n(fd, "id")}`;
  done();
}
export async function deleteCategory(fd: FormData) {
  await sql`delete from categories where id = ${n(fd, "id")}`;
  done();
  redirect("/");
}

export async function addItem(fd: FormData) {
  const name = s(fd, "name");
  if (!name) return;
  const r = await sql`insert into items(category_id, name, unit) values (${n(fd, "category_id")}, ${name}, ${s(fd, "unit") || "κιλό"}) returning id`;
  done();
  redirect(`/i/${r[0].id}`);
}
export async function deleteItem(fd: FormData) {
  const r = await sql`delete from items where id = ${n(fd, "id")} returning category_id`;
  done();
  redirect(r[0] ? `/c/${r[0].category_id}` : "/");
}

/** Saves the item form and its offers in one transaction; `intent` may also add or remove an offer. */
export async function saveItem(fd: FormData) {
  const id = n(fd, "id");
  const intent = s(fd, "intent");
  const mainId = n(fd, "main");
  const stmts = [sql`update items set name = ${s(fd, "name") || "Υλικό"}, unit = ${s(fd, "unit") || "κιλό"}, note = ${s(fd, "note")} where id = ${id}`];
  for (const oid of fd.getAll("oid").map(Number).filter(Number.isInteger)) {
    stmts.push(sql`update offers set supplier_id = ${n(fd, `s_${oid}`)}, price = ${n(fd, `p_${oid}`)},
      days = ${fd.getAll(`d_${oid}`).map(Number)}, note = ${s(fd, `n_${oid}`)} where id = ${oid} and item_id = ${id}`);
  }
  if (mainId) stmts.push(sql`update offers set is_main = (id = ${mainId}) where item_id = ${id}`);
  if (intent.startsWith("rm:")) stmts.push(sql`delete from offers where id = ${Number(intent.slice(3))} and item_id = ${id}`);
  const addAt = intent === "add"
    ? stmts.push(sql`insert into offers(item_id, supplier_id) select ${id}, s.id from suppliers s
        where s.id not in (select supplier_id from offers where item_id = ${id}) order by s.name limit 1 on conflict do nothing returning id`) - 1
    : -1;
  stmts.push(fixMains());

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
  const name = s(fd, "name");
  if (!name) return;
  await sql`insert into suppliers(name, mobile, email) values (${name}, ${s(fd, "mobile")}, ${s(fd, "email")})`;
  done();
}
export async function updateSupplier(fd: FormData) {
  if (!s(fd, "name")) return;
  await sql`update suppliers set name = ${s(fd, "name")}, mobile = ${s(fd, "mobile")}, email = ${s(fd, "email")}, notes = ${s(fd, "notes")} where id = ${n(fd, "id")}`;
  done();
}
export async function deleteSupplier(fd: FormData) {
  await sql.transaction([sql`delete from suppliers where id = ${n(fd, "id")}`, fixMains()]); // offers cascade
  done();
  redirect("/suppliers");
}

export async function addToCart(fd: FormData) {
  await sql`insert into cart(item_id, qty) values (${n(fd, "item_id")}, 1)
    on conflict (item_id) do update set qty = cart.qty + 1`;
  done();
}
/** Sets a quantity; 0 or less removes the line. */
export async function setQty(fd: FormData) {
  const item = n(fd, "item_id");
  const q = n(fd, "qty");
  if (q <= 0) await sql`delete from cart where item_id = ${item}`;
  else await sql`update cart set qty = ${q} where item_id = ${item}`;
  done();
}
export async function bumpQty(fd: FormData) {
  const item = n(fd, "item_id");
  await sql.transaction([
    sql`update cart set qty = qty + ${n(fd, "delta")} where item_id = ${item}`,
    sql`delete from cart where item_id = ${item} and qty <= 0`,
  ]);
  done();
}
export async function clearCart() {
  await sql`delete from cart`;
  done();
}
