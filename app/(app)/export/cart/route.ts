import { csvResponse } from "@/lib/csv";
import { cartLines, decComma, getCart, getItems } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const [cart, items] = await Promise.all([getCart(), getItems()]);
  const lines = cartLines(items, cart).sort((a, b) => (a.offer?.supplier_name ?? "").localeCompare(b.offer?.supplier_name ?? "", "el"));
  const rows: (string | number)[][] = [["Προμηθευτής", "Κινητό", "Υλικό", "Ποσότητα", "Μονάδα", "Τιμή", "Σύνολο"]];
  for (const { it, qty, offer } of lines)
    rows.push([offer?.supplier_name ?? "Χωρίς προμηθευτή", offer?.mobile ?? "", it.name, decComma(qty), it.unit, offer ? decComma(offer.price) : "", offer ? decComma(Math.round(offer.price * qty * 100) / 100) : ""]);
  return csvResponse(rows, "lista-agorwn.csv");
}
