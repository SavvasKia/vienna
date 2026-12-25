// Cells starting with = + - @ are evaluated as formulas by Excel; prefix text like that with an apostrophe.
// Plain numbers (including negative or comma-decimal ones) are left alone.
const safe = (v: string | number) => {
  const s = String(v);
  return /^[=+\-@\t\r]/.test(s) && !/^-?\d+(,\d+)?$/.test(s) ? "'" + s : s;
};
const q = (v: string | number) => `"${safe(v).replace(/"/g, '""')}"`;

/** Excel-friendly CSV (BOM, `;` separator, CRLF) as a downloadable response. */
export function csvResponse(rows: (string | number)[][], filename: string) {
  return new Response("\uFEFF" + rows.map((r) => r.map(q).join(";")).join("\r\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${filename}"` },
  });
}
