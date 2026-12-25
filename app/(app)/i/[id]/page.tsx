import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Plus, ShoppingCart, Trash2 } from "lucide-react";
import Submit from "@/components/Submit";
import { addToCart, deleteItem, saveItem, setQty } from "@/lib/actions";
import AuditList from "@/components/AuditList";
import { getAudit } from "@/lib/audit";
import { DAYS, getCart, getItems, getSuppliers } from "@/lib/db";

export default async function ItemEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ dup?: string }> }) {
  const id = Number((await params).id);
  const { dup } = await searchParams;
  const [items, sup, cart, { entries }] = await Promise.all([getItems(), getSuppliers(), getCart(), getAudit({ entity: "item", id, limit: 20 })]);
  const it = items.find((x) => x.id === id);
  if (!it) notFound();
  const qty = cart[it.id];
  return (
    <>
      <Link className="back" href={`/c/${it.category_id}`}><ChevronLeft className="i" aria-hidden />{it.cat_icon} {it.cat_name}</Link>
      <div className="pagehead"><div className="grow"><h1>{it.name}</h1><p className="sub">Κάθε προμηθευτής έχει τη δική του τιμή και τις δικές του ημέρες παράδοσης.</p></div></div>

      <section className="card stack" aria-labelledby="buy">
        <h2 id="buy" className="sec">Λίστα αγορών</h2>
        {qty ? (
          <div className="stack">
            <div><span className="tag ok"><ShoppingCart className="i" aria-hidden />Είναι στη λίστα</span></div>
            <form action={setQty} className="cluster">
              <input type="hidden" name="item_id" value={it.id} />
              <label className="sr" htmlFor="buy-qty">Ποσότητα</label>
              <input id="buy-qty" className="mono" type="number" step="0.5" min="0" name="qty" defaultValue={qty} style={{ width: 90 }} />
              <span className="sub">{it.unit}</span>
              <Submit className="btn sm">Αλλαγή</Submit>
            </form>
            <div className="cluster">
              <form action={setQty}><input type="hidden" name="item_id" value={it.id} /><input type="hidden" name="qty" value="0" /><Submit className="btn sm">Αφαίρεση από τη λίστα</Submit></form>
              <Link className="btn sm" href="/cart">Άνοιγμα λίστας</Link>
            </div>
          </div>
        ) : (
          <div className="cluster">
            <span className="sub">Δεν είναι στη λίστα αγορών.</span>
            <form action={addToCart}><input type="hidden" name="item_id" value={it.id} /><Submit className="btn primary sm"><ShoppingCart className="i" aria-hidden />Προσθήκη στη λίστα</Submit></form>
          </div>
        )}
      </section>

      <form action={saveItem} className="stack">
        <input type="hidden" name="id" value={it.id} />
        {dup && <input type="hidden" name="dup" value="1" />}
        {dup && <div className="warnbox" role="alert">Δεν αποθηκεύτηκε: ο ίδιος προμηθευτής επιλέχθηκε δύο φορές στο υλικό. Διάλεξε διαφορετικό προμηθευτή για κάθε γραμμή και αποθήκευσε ξανά.</div>}
        <button type="submit" name="intent" value="save" className="sr" tabIndex={-1} aria-hidden>Αποθήκευση</button>
        <section className="card stack" aria-labelledby="det">
          <h2 id="det" className="sec">Στοιχεία υλικού</h2>
          <div className="fields">
            <label className="f" htmlFor="name">Όνομα<input id="name" name="name" defaultValue={it.name} required /></label>
            <label className="f" htmlFor="unit">Μονάδα<input id="unit" name="unit" defaultValue={it.unit} /></label>
          </div>
          <label className="f" htmlFor="note">Σημειώσεις<input id="note" name="note" defaultValue={it.note} placeholder="π.χ. Φρέσκος, όχι κατεψυγμένος" /></label>
        </section>

        <h2 className="sec">Προμηθευτές ({it.offers.length})</h2>
        {it.offers.length === 0 && <div className="warnbox">Το υλικό δεν έχει προμηθευτή. Πρόσθεσε έναν παρακάτω.</div>}
        {it.offers.map((o) => (
          <fieldset key={o.id} className="card offer-edit">
            <legend className="sr">{o.supplier_name}</legend>
            <input type="hidden" name="oid" value={o.id} />
            <div className="row1">
              <label className="f" htmlFor={`s_${o.id}`}>Προμηθευτής
                <select id={`s_${o.id}`} name={`s_${o.id}`} defaultValue={o.supplier_id}>
                  {sup.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
              <label className="f" htmlFor={`p_${o.id}`}>Τιμή €/{it.unit}
                <input id={`p_${o.id}`} className="mono" name={`p_${o.id}`} type="number" inputMode="decimal" step="0.05" min="0" defaultValue={o.price} />
              </label>
            </div>
            <div className="stack" style={{ gap: 6 }}>
              <span className="sub" id={`dl_${o.id}`}>Ημέρες παράδοσης</span>
              <div className="days" role="group" aria-labelledby={`dl_${o.id}`}>
                {DAYS.map((d, i) => (
                  <label className="day" key={i}><input type="checkbox" name={`d_${o.id}`} value={i} defaultChecked={o.days.includes(i)} /><span>{d}</span></label>
                ))}
              </div>
            </div>
            <label className="f" htmlFor={`n_${o.id}`}>Σημείωση προμηθευτή
              <input id={`n_${o.id}`} name={`n_${o.id}`} defaultValue={o.note} placeholder="π.χ. παραγγελία μέχρι 18:00" />
            </label>
            <div className="cluster" style={{ justifyContent: "space-between" }}>
              <label className="radio"><input type="radio" name="main" value={o.id} defaultChecked={o.is_main} />Κύριος προμηθευτής</label>
              <Submit className="btn sm danger" name="intent" value={`rm:${o.id}`}><Trash2 className="i" aria-hidden />Αφαίρεση</Submit>
            </div>
          </fieldset>
        ))}
        <div className="savebar">
          <Submit className="btn primary grow" name="intent" value="save">Αποθήκευση</Submit>
          <Submit className="btn" name="intent" value="add"><Plus className="i" aria-hidden />Προμηθευτής</Submit>
        </div>
      </form>

      <form action={deleteItem}>
        <input type="hidden" name="id" value={it.id} />
        <Submit className="btn danger"><Trash2 className="i" aria-hidden />Διαγραφή υλικού</Submit>
      </form>

      <details className="card">
        <summary>Ιστορικό</summary>
        <AuditList entries={entries} compact />
      </details>
    </>
  );
}
