"use client";
import { useActionState } from "react";
import Submit from "@/components/Submit";
import { login } from "@/lib/login";

export default function Login() {
  const [err, action] = useActionState(login, null);
  return (
    <main style={{ maxWidth: 380, paddingTop: 40 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="login-logo" src="/brand/logo.png" alt="Cremeria Vienna, homemade gelato" width={260} height={260} />
      <form action={action} className="card stack">
        <fieldset className="roles">
          <legend className="sr">Τύπος λογαριασμού</legend>
          <label><input type="radio" name="role" value="admin" defaultChecked /><span><b>Διαχειριστής</b><small>Πλήρης πρόσβαση</small></span></label>
          <label><input type="radio" name="role" value="shift" /><span><b>Βάρδια</b><small>Μόνο κλήση</small></span></label>
        </fieldset>
        <label className="f" htmlFor="password">Κωδικός πρόσβασης
          <input id="password" type="password" name="password" autoFocus required autoComplete="current-password" />
        </label>
        {err && <div className="warnbox" role="alert">{err}. Δοκίμασε ξανά σε λίγο.</div>}
        <Submit className="btn primary lg">Είσοδος</Submit>
      </form>
    </main>
  );
}
