import { csvResponse } from "@/lib/csv";
import { dd, decComma, getItems } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows: (string | number)[][] = [["Κατηγορία", "Υλικό", "Μονάδα", "Προμηθευτής", "Κινητό", "Email", "Τιμή", "Ημέρες παράδοσης", "Κύριος", "Σημείωση"]];
  for (const i of await getItems()) {
    if (!i.offers.length) rows.push([i.cat_name, i.name, i.unit, "Χωρίς προμηθευτή", "", "", "", "", "", i.note]);
    for (const o of i.offers)
      rows.push([i.cat_name, i.name, i.unit, o.supplier_name, o.mobile, o.email, decComma(o.price), dd(o.days), o.is_main ? "Ναι" : "", o.note || i.note]);
  }
  return csvResponse(rows, "promitheies.csv");
}
