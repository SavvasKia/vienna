import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Submit from "@/components/Submit";
import { addSupplier, deleteSupplier, updateSupplier } from "@/lib/actions";
import AuditList from "@/components/AuditList";
import { getAudit } from "@/lib/audit";
import { getItems, getSuppliers } from "@/lib/db";
import { getRole } from "@/lib/session";
import { Contact, Empty } from "@/lib/ui";

export default async function Suppliers({ searchParams }: { searchParams: Promise<{ del?: string }> }) {
  const { del } = await searchParams;
  const [sup, items, role] = await Promise.all([getSuppliers(), getItems(), getRole()]);
  const admin = role === "admin";
  const history = new Map<number, Awaited<ReturnType<typeof getAudit>>["entries"]>();
  if (admin) await Promise.all(sup.map(async (s) => history.set(s.id, (await getAudit({ entity: "supplier", id: s.id, limit: 10 })).entries)));
  const itemsOf = new Map<number, typeof items>();
  for (const i of items) for (const o of i.offers) itemsOf.set(o.supplier_id, [...(itemsOf.get(o.supplier_id) ?? []), i]);
  return (
    <>
      <div className="pagehead"><div className="grow"><h1>Προμηθευτές</h1><p className="sub">{sup.length} προμηθευτές</p></div></div>
      {admin && <details className="card" open={sup.length === 0}>
        <summary><Plus className="i" aria-hidden />Νέος προμηθευτής</summary>
        <form action={addSupplier} className="inline-form">
          <label className="f" htmlFor="ns-name">Όνομα<input id="ns-name" name="name" required /></label>
          <label className="f" htmlFor="ns-mobile">Κινητό<input id="ns-mobile" name="mobile" inputMode="tel" placeholder="69xxxxxxxx" /></label>
          <label className="f" htmlFor="ns-email">Email<input id="ns-email" name="email" type="email" /></label>
          <Submit className="btn primary">Προσθήκη</Submit>
        </form>
      </details>}
      {sup.length === 0 && <Empty title="Κανένας προμηθευτής ακόμα">{admin && "Πρόσθεσε τον πρώτο για να τον συνδέσεις με υλικά."}</Empty>}
      <div className="list">{sup.map((s) => {
        const its = itemsOf.get(s.id) ?? [];
        const alone = its.filter((i) => i.offers.length === 1);
        return (
          <article className="card stack" key={s.id}>
            <div className="stack" style={{ gap: 4 }}>
              <h3 style={{ fontSize: 18 }}>{s.name}</h3>
              <span className="sub">{s.mobile || "χωρίς κινητό"}{s.email ? ` · ${s.email}` : ""}</span>
              <span className="sub">Υλικά: {its.map((i) => i.name).join(", ") || "κανένα"}</span>
              {s.notes && <span className="sub">{s.notes}</span>}
            </div>
            <Contact s={s} />
            {admin && <div className="cluster">
              <details style={{ flex: "1 1 100%" }}>
                <summary><Pencil className="i" aria-hidden />Επεξεργασία</summary>
                <form action={updateSupplier} className="stack">
                  <input type="hidden" name="id" value={s.id} />
                  <div className="fields">
                    <label className="f" htmlFor={`n${s.id}`}>Όνομα<input id={`n${s.id}`} name="name" defaultValue={s.name} required /></label>
                    <label className="f" htmlFor={`m${s.id}`}>Κινητό<input id={`m${s.id}`} name="mobile" inputMode="tel" defaultValue={s.mobile} /></label>
                    <label className="f" htmlFor={`e${s.id}`}>Email<input id={`e${s.id}`} name="email" type="email" defaultValue={s.email} /></label>
                    <label className="f" htmlFor={`t${s.id}`}>Σημειώσεις<input id={`t${s.id}`} name="notes" defaultValue={s.notes} /></label>
                  </div>
                  <div className="cluster"><Submit className="btn primary">Αποθήκευση</Submit></div>
                </form>
              </details>
              {del !== String(s.id) && <Link className="btn sm danger" href={`/suppliers?del=${s.id}`}><Trash2 className="i" aria-hidden />Διαγραφή</Link>}
            </div>}
            {admin && <details><summary>Ιστορικό</summary><AuditList entries={history.get(s.id) ?? []} compact /></details>}
            {admin && del === String(s.id) && (
              <div className="warnbox stack">
                <b>Διαγραφή του «{s.name}»;</b>
                <span>Θα αφαιρεθεί από {its.length} υλικά ({its.map((i) => i.name).join(", ") || "κανένα"}).
                {alone.length > 0 && <> Τα {alone.map((i) => `«${i.name}»`).join(", ")} θα μείνουν χωρίς προμηθευτή.</>}</span>
                <form action={deleteSupplier} className="cluster">
                  <input type="hidden" name="id" value={s.id} />
                  <Submit className="btn danger solid">Ναι, διαγραφή</Submit>
                  <Link className="btn" href="/suppliers">Άκυρο</Link>
                </form>
              </div>
            )}
          </article>
        );
      })}</div>
    </>
  );
}
