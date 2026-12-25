import Link from "next/link";
import { DAYS, FULL_DAYS, deliversOn, getCart, getItems, todayIdx } from "@/lib/db";
import { getRole } from "@/lib/session";
import { Empty, ItemRow } from "@/lib/ui";

export default async function Today({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await searchParams;
  const t = todayIdx();
  const sel = d !== undefined && /^[0-6]$/.test(d) ? Number(d) : t;
  const [cart, items, role] = await Promise.all([getCart(), getItems(), getRole()]);
  const byDay = DAYS.map((_, k) => deliversOn(items, k));
  const r = byDay[sel];
  return (
    <>
      <div className="pagehead">
        <div className="grow">
          <h1>{sel === t ? "Σήμερα παραδίδουν" : `Παραδόσεις: ${FULL_DAYS[sel]}`}</h1>
          <p className="sub">{FULL_DAYS[sel]}{sel === t ? " (σήμερα)" : ""} · με βάση τις ημέρες παράδοσης του κύριου προμηθευτή κάθε υλικού · {r.length} υλικά</p>
        </div>
      </div>
      <nav className="daytabs" aria-label="Επιλογή ημέρας">
        {DAYS.map((name, k) => (
          <Link key={k} href={k === t ? "/today" : `/today?d=${k}`} className="daytab" aria-current={k === sel ? "page" : undefined}>
            <span>{name}</span><span className="num">{byDay[k].length}</span>{k === t && <small>σήμερα</small>}
          </Link>
        ))}
      </nav>
      {r.length ? <div className="list">{r.map((i) => <ItemRow key={i.id} it={i} qty={cart[i.id]} readOnly={role !== "admin"} />)}</div> : <Empty title="Καμία παράδοση αυτή την ημέρα">Όρισε ημέρες παράδοσης στα υλικά για να εμφανίζονται εδώ.</Empty>}
    </>
  );
}
