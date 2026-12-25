import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, cookieOptions, verifySession } from "@/lib/auth";

// Pages a shift account may not open (it can only browse and call).
const ADMIN_ONLY = /^\/(i|export|audit)(\/|$)/;

export async function proxy(req: NextRequest) {
  if (!process.env.APP_PASSWORD) return new NextResponse("APP_PASSWORD is not configured", { status: 503 });
  if (req.nextUrl.pathname === "/login") return NextResponse.next();
  const c = req.cookies.get(COOKIE)?.value ?? "";
  const role = await verifySession(c);
  if (role) {
    if (role === "shift" && ADMIN_ONLY.test(req.nextUrl.pathname)) return NextResponse.redirect(new URL("/", req.url));
    const res = NextResponse.next();
    res.cookies.set(COOKIE, c, cookieOptions()); // sliding renewal
    return res;
  }
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

// Everything is gated except exact public files and the two asset folders.
export const config = {
  matcher: ["/((?!_next/static/|_next/image|favicon\\.ico$|manifest\\.webmanifest$|sw\\.js$|offline$|icon\\.png$|apple-icon\\.png$|icons/|brand/).*)"],
};
