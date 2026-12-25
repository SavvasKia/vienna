import { sql } from "./db";
import type { Role } from "./auth";

export type Change = { f: string; from?: string; to?: string };
export type Entity = "item" | "supplier" | "category" | "cart" | "session";
export type Entry = { id: number; actor: Role; action: string; entity: Entity; entity_id: number | null; label: string; changes: Change[]; d: string; t: string; day: string };

export const ACTIONS: Record<string, string> = {
  "item.add": "Νέο υλικό", "item.update": "Αλλαγή υλικού", "item.delete": "Διαγραφή υλικού",
  "category.add": "Νέα κατηγορία", "category.update": "Αλλαγή κατηγορίας", "category.delete": "Διαγραφή κατηγορίας",
  "supplier.add": "Νέος προμηθευτής", "supplier.update": "Αλλαγή προμηθευτή", "supplier.delete": "Διαγραφή προμηθευτή",
  "cart.add": "Προσθήκη στη λίστα", "cart.qty": "Αλλαγή ποσότητας", "cart.remove": "Αφαίρεση από τη λίστα", "cart.clear": "Άδειασμα λίστας",
  login: "Είσοδος", "login.failed": "Αποτυχημένη είσοδος", logout: "Έξοδος",
};
export const ROLE_LABEL: Record<Role, string> = { admin: "Διαχειριστής", shift: "Βάρδια" };
export const ENTITY_LABEL: Record<Entity, string> = { item: "Υλικά", supplier: "Προμηθευτές", category: "Κατηγορίες", cart: "Λίστα αγορών", session: "Είσοδοι" };

type A = { action: string; entity: Entity; id?: number | null; label: string; changes?: Change[] };
const json = (c?: Change[]) => JSON.stringify(c ?? []);

/** Insert statement for use inside `sql.transaction([...])`, so a change and its log row commit together. */
export const auditStmt = (actor: Role, a: A) =>
  sql`insert into audit_log(actor, action, entity, entity_id, label, changes)
    values (${actor}, ${a.action}, ${a.entity}, ${a.id ?? null}, ${a.label}, ${json(a.changes)}::jsonb)`;

/** Only the fields whose value differs. */
export const diffs = (rows: [string, unknown, unknown][]): Change[] =>
  rows.filter(([, a, b]) => String(a) !== String(b)).map(([f, a, b]) => ({ f, from: String(a), to: String(b) }));

type Filter = { role?: string; entity?: string; id?: number; from?: string; to?: string; before?: number; limit?: number };
const date = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null);
const oneOf = <T extends string>(s: string | undefined, all: readonly T[]) => (s && (all as readonly string[]).includes(s) ? s : null);

/** Newest first. Returns up to `limit` entries plus whether more exist. */
export async function getAudit(f: Filter = {}) {
  const limit = f.limit ?? 50;
  const rows = (await sql`select id, actor, action, entity, entity_id, label, changes,
      to_char(at at time zone 'Europe/Athens', 'DD/MM/YYYY') as d,
      to_char(at at time zone 'Europe/Athens', 'HH24:MI') as t,
      to_char(at at time zone 'Europe/Athens', 'YYYY-MM-DD') as day
    from audit_log
    where (${oneOf(f.role, ["admin", "shift"])}::text is null or actor = ${oneOf(f.role, ["admin", "shift"])})
      and (${oneOf(f.entity, ["item", "supplier", "category", "cart", "session"])}::text is null or entity = ${oneOf(f.entity, ["item", "supplier", "category", "cart", "session"])})
      and (${f.id ?? null}::int is null or entity_id = ${f.id ?? null})
      and (${date(f.from)}::date is null or (at at time zone 'Europe/Athens')::date >= ${date(f.from)}::date)
      and (${date(f.to)}::date is null or (at at time zone 'Europe/Athens')::date <= ${date(f.to)}::date)
      and (${f.before ?? null}::bigint is null or id < ${f.before ?? null})
    order by id desc limit ${limit + 1}`) as Entry[];
  return { entries: rows.slice(0, limit), more: rows.length > limit };
}
