import Link from "next/link";
import { notFound } from "next/navigation";
import AuditList from "@/components/AuditList";
import { ENTITY_LABEL, ROLE_LABEL, getAudit } from "@/lib/audit";
import { getRole } from "@/lib/session";

type P = { role?: string; entity?: string; from?: string; to?: string; before?: string };

export default async function Audit({ searchParams }: { searchParams: Promise<P> }) {
  if ((await getRole()) !== "admin") notFound();
  const p = await searchParams;
  const { entries, more } = await getAudit({ role: p.role, entity: p.entity, from: p.from, to: p.to, before: Number(p.before) || undefined });
  const q = (extra: Record<string, string>) => "/audit?" + new URLSearchParams({ ...Object.fromEntries(Object.entries(p).filter(([k, v]) => v && k !== "before")), ...extra });
  return (
    <>
      <div className="pagehead"><div className="grow"><h1>Ιστορικό αλλαγών</h1><p className="sub">Ποιος άλλαξε τι και πότε (ώρα Ελλάδας)</p></div></div>
      <form method="get" action="/audit" className="card inline-form">
        <label className="f" htmlFor="role">Λογαριασμός
          <select id="role" name="role" defaultValue={p.role ?? ""}><option value="">Όλοι</option>{Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </label>
        <label className="f" htmlFor="entity">Τι
          <select id="entity" name="entity" defaultValue={p.entity ?? ""}><option value="">Όλα</option>{Object.entries(ENTITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </label>
        <label className="f" htmlFor="from">Από<input id="from" name="from" type="date" defaultValue={p.from} /></label>
        <label className="f" htmlFor="to">Έως<input id="to" name="to" type="date" defaultValue={p.to} /></label>
        <button className="btn primary" type="submit">Φίλτρο</button>
        <Link className="btn" href="/audit">Καθαρισμός</Link>
      </form>
      <section className="card"><AuditList entries={entries} /></section>
      {more && <div className="cluster"><Link className="btn" href={q({ before: String(entries[entries.length - 1].id) })}>Περισσότερα</Link></div>}
    </>
  );
}
