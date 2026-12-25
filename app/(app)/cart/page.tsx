import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import Submit from "@/components/Submit";
import { bumpQty, clearCart } from "@/lib/actions";
import { cartCount, cartLines, eur, getCart, getItems, type Offer } from "@/lib/db";
import { getRole } from "@/lib/session";
import { Contact, Empty } from "@/lib/ui";

export default async function Cart() {
  const [cart, items, role] = await Promise.all([getCart(), getItems(), getRole()]);
  const admin = role === "admin";
  const lines = cartLines(items, cart);
  const groups = new Map<number, { offer: Offer; lines: typeof lines }>();
  for (const l of lines) {
    if (!l.offer) continue;
    const g = groups.get(l.offer.supplier_id) ?? { offer: l.offer, lines: [] };
    g.lines.push(l);
    groups.set(l.offer.supplier_id, g);
  }
  const noSup = lines.filter((l) => !l.offer);
  return (
    <>
      <div className="pagehead">
        <div className="grow"><h1>Λίστα αγορών</h1><p className="sub">{cartCount(cart)} υλικά · {groups.size} προμηθευτές · ομαδοποιημένα ανά κύριο προμηθευτή</p></div>
        {admin && lines.length > 0 && <form action={clearCart}><Submit className="btn sm"><Trash2 className="i" aria-hidden />Άδειασμα</Submit></form>}
      </div>
      {lines.length === 0 && <Empty title="Η λίστα είναι άδεια">{admin && <>Πάτα «Λίστα» δίπλα σε ένα υλικό για να το προσθέσεις. <Link href="/" className="link">Πίνακας</Link></>}</Empty>}
      <div className="list">
        {[...groups.values()].map(({ offer: o, lines: l }) => {
          const total = l.reduce((a, x) => a + x.qty * o.price, 0);
          const msg = "Καλημέρα, θα ήθελα:\n" + l.map((x) => `• ${x.it.name}: ${x.qty} ${x.it.unit}`).join("\n") + "\nΕυχαριστώ!";
          return (
            <section className="card stack" key={o.supplier_id} aria-label={o.supplier_name}>
              <div className="cluster spread">
                <h2 className="title">{o.supplier_name}</h2>
                <span className="sub">≈ <span className="num strong">{eur(total)}</span></span>
              </div>
              <div>
                {l.map(({ it, qty }) => (
                  <div className="line" key={it.id}>
                    <div className="n"><b className="strong">{it.name}</b><div className="sub">{it.unit}</div></div>
                    {admin ? <div className="stepper" role="group" aria-label={`Ποσότητα ${it.name}`}>
                      <form action={bumpQty}><input type="hidden" name="item_id" value={it.id} /><input type="hidden" name="delta" value="-1" /><Submit className="btn" aria-label="Λιγότερο"><Minus className="i" aria-hidden /></Submit></form>
                      <span className="q">{qty}</span>
                      <form action={bumpQty}><input type="hidden" name="item_id" value={it.id} /><input type="hidden" name="delta" value="1" /><Submit className="btn" aria-label="Περισσότερο"><Plus className="i" aria-hidden /></Submit></form>
                    </div> : <span className="q num strong">{qty}</span>}
                  </div>
                ))}
              </div>
              <details>
                <summary>Δες το μήνυμα παραγγελίας</summary>
                <pre>{msg}</pre>
              </details>
              <Contact s={o} msg={msg} size="lg" />
            </section>
          );
        })}
      </div>
      {noSup.length > 0 && <div className="warnbox">Χωρίς προμηθευτή, δεν μπορούν να παραγγελθούν: {noSup.map((l) => l.it.name).join(", ")}</div>}
    </>
  );
}
