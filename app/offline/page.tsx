export const metadata = { title: "Χωρίς σύνδεση" };

export default function Offline() {
  return (
    <main style={{ maxWidth: 420, paddingTop: 72 }}>
      <h1>Δεν υπάρχει σύνδεση</h1>
      <p className="sub">Η εφαρμογή χρειάζεται internet για να δείξει τους προμηθευτές και τις τιμές. Έλεγξε τη σύνδεσή σου και δοκίμασε ξανά.</p>
      <div><a className="btn primary" href="/">Δοκίμασε ξανά</a></div>
    </main>
  );
}
