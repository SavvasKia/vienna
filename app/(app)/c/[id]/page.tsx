import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Plus, Settings2 } from "lucide-react";
import IconPicker from "@/components/IconPicker";
import Submit from "@/components/Submit";
import { addItem, deleteCategory, renameCategory } from "@/lib/actions";
import { getCart, getCategories, getItems } from "@/lib/db";
import { getRole } from "@/lib/session";
import { Empty, ItemRow } from "@/lib/ui";

export default async function Cat({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [cats, cart, all, role] = await Promise.all([getCategories(), getCart(), getItems(), getRole()]);
  const admin = role === "admin";
  const c = cats.find((x) => x.id === id);
  if (!c) notFound();
  const items = all.filter((i) => i.category_id === id);
  return (
    <>
      <Link className="back" href="/"><ChevronLeft className="i" aria-hidden />Όλες οι κατηγορίες</Link>
      <div className="pagehead"><div className="grow"><h1>{c.icon} {c.name}</h1><p className="sub">{items.length} υλικά</p></div></div>
      {admin && <form action={addItem} className="card inline-form">
        <input type="hidden" name="category_id" value={id} />
        <label className="f" htmlFor="new-item">Νέο υλικό<input id="new-item" name="name" placeholder="π.χ. Κιμάς μοσχαρίσιος" required /></label>
        <label className="f" htmlFor="new-unit" style={{ flex: "0 0 110px" }}>Μονάδα<input id="new-unit" name="unit" placeholder="κιλό" /></label>
        <Submit className="btn primary"><Plus className="i" aria-hidden />Προσθήκη</Submit>
      </form>}
      {items.length ? <div className="list">{items.map((i) => <ItemRow key={i.id} it={i} qty={cart[i.id]} readOnly={!admin} />)}</div> : <Empty title="Κανένα υλικό ακόμα">{admin && "Πρόσθεσε το πρώτο από τη φόρμα πιο πάνω."}</Empty>}
      {admin && <details className="card">
        <summary><Settings2 className="i" aria-hidden />Ρυθμίσεις κατηγορίας</summary>
        <div className="stack">
          <form action={renameCategory} className="stack">
            <input type="hidden" name="id" value={id} />
            <label className="f" htmlFor="rn-name">Όνομα<input id="rn-name" name="name" defaultValue={c.name} required /></label>
            <IconPicker id="rn-custom" defaultValue={c.icon} />
            <div className="cluster"><Submit className="btn primary">Αποθήκευση</Submit></div>
          </form>
          <form action={deleteCategory}>
            <input type="hidden" name="id" value={id} />
            <Submit className="btn danger">Διαγραφή κατηγορίας και των υλικών της</Submit>
          </form>
        </div>
      </details>}
    </>
  );
}
