import { cache } from "react";
import { neon } from "@neondatabase/serverless";

export const sql = neon(process.env.DATABASE_URL!);

export const DAYS = ["Δε", "Τρ", "Τε", "Πε", "Πα", "Σα", "Κυ"];
export const FULL_DAYS = ["Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο", "Κυριακή"];

export type Offer = {
  id: number;
  supplier_id: number;
  supplier_name: string;
  mobile: string;
  email: string;
  price: number;
  days: number[];
  note: string;
  is_main: boolean;
};
export type Item = {
  id: number;
  category_id: number;
  name: string;
  unit: string;
  note: string;
  cat_name: string;
  cat_icon: string;
  offers: Offer[];
};
export type Supplier = { id: number; name: string; mobile: string; email: string; notes: string };
export type Category = { id: number; name: string; icon: string; count: number };

const comma = (s: string) => s.replace(".", ",");
export const decComma = (n: number | string) => comma(String(n));
export const eur = (n: number) => comma(n.toFixed(2)) + " €";
export const dd = (a: number[]) => a.map((i) => DAYS[i]).join(" · ") || "—";
/** Greek mobile digits without country code, however it was typed ("+30 694…", "0030694…", "694 …"). */
export const phoneDigits = (mobile: string) => mobile.replace(/\D/g, "").replace(/^(00)?30(?=\d{10}$)/, "");
export const telHref = (mobile: string) => `tel:+30${phoneDigits(mobile)}`;
export const mainOf = (it: Item) => it.offers.find((o) => o.is_main) ?? it.offers[0];
export const deliversOn = (items: Item[], day: number) => items.filter((i) => i.offers.length && mainOf(i).days.includes(day));

const athensDay = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Europe/Athens" });
export const todayIdx = () => ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(athensDay.format(new Date()));

// cache(): layout and page share one query per request.
export const getCategories = cache(async (): Promise<Category[]> => {
  return (await sql`select c.id, c.name, c.icon, count(i.id)::int as count
    from categories c left join items i on i.category_id = c.id group by c.id order by c.id`) as Category[];
});

export const getSuppliers = cache(async (): Promise<Supplier[]> => {
  return (await sql`select id, name, mobile, email, notes from suppliers order by name`) as Supplier[];
});

export const getItems = cache(async (): Promise<Item[]> => {
  const [items, offers] = await Promise.all([
    sql`select i.id, i.category_id, i.name, i.unit, i.note, c.name as cat_name, c.icon as cat_icon
      from items i join categories c on c.id = i.category_id order by i.name`,
    sql`select o.id, o.item_id, o.supplier_id, s.name as supplier_name, s.mobile, s.email,
      o.price::float8 as price, o.days, o.note, o.is_main
      from offers o join suppliers s on s.id = o.supplier_id order by o.price`,
  ]);
  const byItem = new Map<number, Offer[]>();
  for (const o of offers as (Offer & { item_id: number })[]) byItem.set(o.item_id, [...(byItem.get(o.item_id) ?? []), o]);
  return (items as Omit<Item, "offers">[]).map((it) => ({ ...it, offers: byItem.get(it.id) ?? [] }));
});

export const getCart = cache(async (): Promise<Record<number, number>> => {
  const r = (await sql`select item_id, qty::float8 as qty from cart`) as { item_id: number; qty: number }[];
  return Object.fromEntries(r.map((x) => [x.item_id, x.qty]));
});

export const cartCount = (cart: Record<number, number>) => Object.keys(cart).length;

/** Cart lines with the offer they would be ordered from (the item's main offer), if any. */
export function cartLines(items: Item[], cart: Record<number, number>) {
  return items.filter((it) => cart[it.id]).map((it) => ({ it, qty: cart[it.id], offer: it.offers.length ? mainOf(it) : null }));
}
