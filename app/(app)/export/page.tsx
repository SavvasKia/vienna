import { FileSpreadsheet, Printer, ShoppingCart } from "lucide-react";
import { cartCount, getCart, getCategories, getItems, getSuppliers } from "@/lib/db";

export default async function Export() {
  const [cats, items, sup, cart] = await Promise.all([getCategories(), getItems(), getSuppliers(), getCart()]);
  const cards = [
    { href: "/export/csv", Icon: FileSpreadsheet, title: "Κατάλογος σε Excel (CSV)", text: "Όλα τα υλικά με προμηθευτές, τιμές, ημέρες παράδοσης και σημειώσεις.", cta: "Λήψη" },
    { href: "/export/cart", Icon: ShoppingCart, title: "Λίστα αγορών σε Excel (CSV)", text: "Τα υλικά της λίστας ομαδοποιημένα ανά κύριο προμηθευτή, με ποσότητες και εκτιμώμενο κόστος.", cta: "Λήψη" },
    { href: "/export/print", Icon: Printer, title: "Εκτυπώσιμος κατάλογος", text: "Άνοιξέ τον και διάλεξε «Αποθήκευση ως PDF» στην εκτύπωση.", cta: "Άνοιγμα" },
  ];
  return (
    <>
      <div className="pagehead"><div className="grow"><h1>Εξαγωγή</h1><p className="sub">Κατέβασε τα δεδομένα σου ή τύπωσε τον κατάλογο.</p></div></div>
      <div className="tiles four">
        <div className="tile"><span className="v">{cats.length}</span><span className="l">κατηγορίες</span></div>
        <div className="tile"><span className="v">{items.length}</span><span className="l">υλικά</span></div>
        <div className="tile"><span className="v">{sup.length}</span><span className="l">προμηθευτές</span></div>
        <div className="tile"><span className="v">{cartCount(cart)}</span><span className="l">στη λίστα αγορών</span></div>
      </div>
      <div className="list">
        {cards.map(({ href, Icon, title, text, cta }) => (
          <div className="card xcard" key={href}>
            <span className="xicon"><Icon className="i" aria-hidden /></span>
            <div className="grow"><b>{title}</b><div className="sub">{text}</div></div>
            <a className="btn primary" href={href}>{cta}</a>
          </div>
        ))}
      </div>
    </>
  );
}
