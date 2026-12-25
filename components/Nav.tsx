"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Download, History, LayoutGrid, ShoppingCart, Truck, Users } from "lucide-react";

const tabs = [
  { href: "/", label: "Πίνακας", Icon: LayoutGrid },
  { href: "/today", label: "Σήμερα", Icon: Truck },
  { href: "/cart", label: "Λίστα", Icon: ShoppingCart },
  { href: "/suppliers", label: "Προμηθευτές", Icon: Users },
  { href: "/export", label: "Εξαγωγή", Icon: Download },
  { href: "/audit", label: "Ιστορικό", Icon: History },
];

const ADMIN_ONLY = ["/export", "/audit"];

export default function Nav({ cart, readOnly }: { cart: number; readOnly?: boolean }) {
  const path = usePathname();
  const active = (h: string) => (h === "/" ? path === "/" || path.startsWith("/c/") || path.startsWith("/i/") : path.startsWith(h));
  return (
    <nav className="tabs" aria-label="Κύρια πλοήγηση">
      {tabs.filter((t) => !(readOnly && ADMIN_ONLY.includes(t.href))).map(({ href, label, Icon }) => (
        <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}>
          <Icon className="i" aria-hidden />
          {label}
          {href === "/cart" && cart > 0 && <span className="badge">{cart}</span>}
        </Link>
      ))}
    </nav>
  );
}
