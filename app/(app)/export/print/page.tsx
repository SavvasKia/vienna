import { dd, eur, getItems } from "@/lib/db";
import PrintButton from "./PrintButton";

export default async function Print() {
  const items = await getItems();
  const byCat = Map.groupBy(items, (i) => i.cat_name);
  return (
    <>
      <div className="noprint"><PrintButton /></div>
      <h2>Κατάλογος προμηθευτών</h2>
      {[...byCat].map(([c, list]) => (
        <div key={c}>
          <h3>{c}</h3>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <tbody>
              {list.flatMap((i) => i.offers.length
                ? i.offers.map((o) => (
                    <tr key={o.id} style={{ borderBottom: "1px solid #ddd" }}>
                      <td>{i.name}</td><td>{o.supplier_name}{o.is_main ? " ★" : ""}</td><td>{o.mobile}</td><td>{eur(o.price)}/{i.unit}</td><td>{dd(o.days)}</td>
                    </tr>))
                : [<tr key={i.id}><td>{i.name}</td><td colSpan={4}>Χωρίς προμηθευτή</td></tr>])}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}
