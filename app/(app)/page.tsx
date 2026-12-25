import Link from "next/link";
import { Plus } from "lucide-react";
import IconPicker from "@/components/IconPicker";
import Submit from "@/components/Submit";
import { addCategory } from "@/lib/actions";
import { cartCount, deliversOn, getCart, getCategories, getItems, getSuppliers, todayIdx } from "@/lib/db";
import { getRole } from "@/lib/session";
import { Empty, ItemRow } from "@/lib/ui";

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const [cart, items, role] = await Promise.all([getCart(), getItems(), getRole()]);
  const admin = role === "admin";
  if (q?.trim()) {
    const t = q.trim().toLowerCase();
    const r = items.filter((i) => i.name.toLowerCase().includes(t) || i.offers.some((o) => o.supplier_name.toLowerCase().includes(t)));
    return (
      <>
        <div className="pagehead"><div className="grow"><h1>Αποτελέσματα για «{q}»</h1><p className="sub">{r.length} υλικά</p></div></div>
        {r.length ? <div className="list">{r.map((i) => <ItemRow key={i.id} it={i} qty={cart[i.id]} readOnly={!admin} />)}</div> : <Empty title="Δεν βρέθηκε τίποτα">Δοκίμασε άλλη λέξη ή μέρος του ονόματος.</Empty>}
      </>
    );
  }
  const [cats, sup] = await Promise.all([getCategories(), getSuppliers()]);
  const deliveringToday = deliversOn(items, todayIdx()).length;
  return (
    <>
      <div className="pagehead"><div className="grow"><h1>Πίνακας</h1><p className="sub">{items.length} υλικά · {sup.length} προμηθευτές</p></div></div>
      {sup.length > 0 && (
        <div className="tiles">
          <Link className="tile" href="/today"><span className="v">{deliveringToday}</span><span className="l">παραδίδουν σήμερα</span></Link>
          <Link className="tile" href="/cart"><span className="v">{cartCount(cart)}</span><span className="l">στη λίστα αγορών</span></Link>
          <Link className="tile" href="/suppliers"><span className="v">{sup.length}</span><span className="l">προμηθευτές</span></Link>
        </div>
      )}
      {cats.length === 0 && admin && (
        <Empty title="Ξεκίνα από εδώ">
          <ol className="steps">
            <li>Πρόσθεσε τους <Link href="/suppliers" className="link">προμηθευτές</Link> σου με κινητό και email.</li>
            <li>Φτιάξε μια κατηγορία πρώτων υλών, π.χ. Κρέατα.</li>
            <li>Μέσα στην κατηγορία πρόσθεσε υλικά και όρισε τιμή και ημέρες παράδοσης ανά προμηθευτή.</li>
          </ol>
        </Empty>
      )}
      {cats.length > 0 && <h2 className="sec">Κατηγορίες</h2>}
      <div className="cats">
        {cats.map((c) => (
          <Link className="cat" key={c.id} href={`/c/${c.id}`}>
            <div className="ic">{c.icon}</div><b>{c.name}</b><span>{c.count} υλικά</span>
          </Link>
        ))}
      </div>
      {admin && <details className="card">
        <summary><Plus className="i" aria-hidden />Νέα κατηγορία</summary>
        <form action={addCategory} className="stack">
          <label className="f" htmlFor="cat-name">Όνομα<input id="cat-name" name="name" placeholder="π.χ. Κρέατα" required /></label>
          <IconPicker id="cat-custom" />
          <div className="cluster"><Submit className="btn primary">Προσθήκη κατηγορίας</Submit></div>
        </form>
      </details>}
    </>
  );
}
