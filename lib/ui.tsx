import Link from "next/link";
import { Mail, MessageCircle, Pencil, Phone, Plus, Send, ShoppingCart, Star, TriangleAlert } from "lucide-react";
import { addToCart } from "./actions";
import { DAYS, eur, phoneDigits, telHref, todayIdx, type Item } from "./db";
import Submit from "@/components/Submit";

export function Contact({ s, msg, size = "" }: { s: { mobile: string; email: string }; msg?: string; size?: string }) {
  const m = phoneDigits(s.mobile);
  const t = encodeURIComponent(msg ?? "");
  return (
    <div className="cluster">
      {m && <a className={`btn primary ${size}`} href={`tel:+30${m}`}><Phone className="i" aria-hidden />Κλήση</a>}
      {m && <a className={`btn ${size}`} href={`https://wa.me/30${m}?text=${t}`}><MessageCircle className="i" aria-hidden />WhatsApp</a>}
      {m && <a className={`btn ${size}`} href={`viber://chat?number=%2B30${m}`}><Send className="i" aria-hidden />Viber</a>}
      {s.email && <a className={`btn ${size}`} href={`mailto:${s.email}?body=${t}`}><Mail className="i" aria-hidden />Email</a>}
    </div>
  );
}

export function DayStrip({ days, today }: { days: number[]; today?: number }) {
  return (
    <span className="strip" role="img" aria-label={"Παράδοση: " + (days.map((d) => DAYS[d]).join(", ") || "καμία ημέρα")}>
      {DAYS.map((d, i) => <i key={i} className={`${days.includes(i) ? "on" : ""} ${i === today ? "today" : ""}`}>{d}</i>)}
    </span>
  );
}

export function ItemRow({ it, qty, readOnly }: { it: Item; qty?: number; readOnly?: boolean }) {
  const best = it.offers.length ? Math.min(...it.offers.map((o) => o.price)) : 0;
  const today = todayIdx();
  return (
    <article className="item">
      <div className="item-h">
        <div className="t">
          {readOnly ? <b>{it.name}</b> : <Link href={`/i/${it.id}`} style={{ textDecoration: "none" }}><b>{it.name}</b></Link>}
          <div className="sub">{it.cat_icon} {it.cat_name} · {it.offers.length} {it.offers.length === 1 ? "προμηθευτής" : "προμηθευτές"} · ανά {it.unit}</div>
          {it.note && <div className="sub">{it.note}</div>}
        </div>
        <div className="cluster acts">
          {qty ? <Link href="/cart" className="tag ok"><ShoppingCart className="i" aria-hidden />Στη λίστα: {qty} {it.unit}</Link> : null}
          {!readOnly && <><form action={addToCart}>
            <input type="hidden" name="item_id" value={it.id} />
            <Submit className="btn sm" aria-label={`Προσθήκη ${it.name} στη λίστα`}><Plus className="i" aria-hidden />Λίστα</Submit>
          </form>
          <Link className="btn sm icon" href={`/i/${it.id}`} aria-label={`Επεξεργασία ${it.name}`} title="Επεξεργασία"><Pencil className="i" aria-hidden /></Link></>}
        </div>
      </div>
      {it.offers.length === 0 && (
        <div className="none"><span className="tag bad"><TriangleAlert className="i" aria-hidden />Χωρίς προμηθευτή</span></div>
      )}
      {it.offers.map((o) => (
        <div className="offer" key={o.id}>
          <div className="who">
            <div className="cluster">
              <b>{o.supplier_name}</b>
              {o.is_main && <span className="tag accent"><Star className="i" aria-hidden />Κύριος</span>}
              {o.price === best && it.offers.length > 1 && <span className="tag ok">Φθηνότερος</span>}
            </div>
            <DayStrip days={o.days} today={today} />
            {o.note && <span className="sub">{o.note}</span>}
          </div>
          <span className="price">{eur(o.price)}<small> /{it.unit}</small></span>
          <div className="cluster">
            {o.mobile && <a className="btn icon" href={telHref(o.mobile)} aria-label={`Κλήση ${o.supplier_name}`}><Phone className="i" aria-hidden /></a>}
            {o.email && <a className="btn icon" href={`mailto:${o.email}`} aria-label={`Email ${o.supplier_name}`}><Mail className="i" aria-hidden /></a>}
          </div>
        </div>
      ))}
    </article>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="empty"><b>{title}</b>{children}</div>;
}
