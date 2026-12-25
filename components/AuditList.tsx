import { ACTIONS, ROLE_LABEL, type Entry } from "@/lib/audit";

/** Entries are newest first; a date heading appears whenever the day changes. */
export default function AuditList({ entries, compact }: { entries: Entry[]; compact?: boolean }) {
  if (!entries.length) return <p className="sub">Καμία καταγραφή ακόμα.</p>;
  let day = "";
  return (
    <div className="audit">
      {entries.map((e) => {
        const head = e.day !== day ? <h3 className="audit-day">{e.d}</h3> : null;
        day = e.day;
        return (
          <div key={e.id}>
            {head}
            <div className="audit-row">
              <span className="num audit-t">{e.t}</span>
              <div className="stack" style={{ gap: 2 }}>
                <div className="cluster">
                  <b>{ACTIONS[e.action] ?? e.action}</b>
                  {!compact && e.entity !== "session" && <span>«{e.label}»</span>}
                  <span className={`tag ${e.actor === "admin" ? "accent" : ""}`}>{ROLE_LABEL[e.actor]}</span>
                </div>
                {e.changes.map((c, i) => (
                  <span className="sub" key={i}>{c.f}: {c.from !== undefined && <>{c.from} → </>}<b className="strong">{c.to ?? "—"}</b></span>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
