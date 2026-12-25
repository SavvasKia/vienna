import Link from "next/link";
import { LogOut, Search } from "lucide-react";
import Nav from "@/components/Nav";
import { InstallButton, IosHint } from "@/components/PwaRegister";
import Submit from "@/components/Submit";
import { cartCount, getCart } from "@/lib/db";
import { logout } from "@/lib/login";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const cart = cartCount(await getCart());
  return (
    <>
      <header className="top">
        <div className="top-in">
          <Link href="/" className="brand">{/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/mark.png" alt="" width={40} height={40} />
            <span><b>Cremeria Vienna</b><small>Προμήθειες</small></span>
          </Link>
          <Nav cart={cart} />
          <form action="/" method="get" className="search" role="search">
            <Search className="i" aria-hidden />
            <label className="sr" htmlFor="q">Αναζήτηση</label>
            <input id="q" name="q" type="search" placeholder="Αναζήτηση υλικού ή προμηθευτή" />
          </form>
          <InstallButton />
          <form action={logout}><Submit className="btn icon ghost" aria-label="Έξοδος" title="Έξοδος"><LogOut className="i" aria-hidden /></Submit></form>
        </div>
      </header>
      <main><IosHint />{children}</main>
    </>
  );
}
