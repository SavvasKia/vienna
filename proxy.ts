import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, cookieOptions, safeEqual, sessionToken } from "@/lib/auth";

let expected: Promise<string> | undefined; // HMAC of a constant: compute once per instance

export async function proxy(req: NextRequest) {
  const pw = process.env.APP_PASSWORD;
  if (!pw) return new NextResponse("APP_PASSWORD is not configured", { status: 503 });
  if (req.nextUrl.pathname === "/login") return NextResponse.next();
  const c = req.cookies.get(COOKIE)?.value ?? "";
  if (c && safeEqual(c, await (expected ??= sessionToken(pw)))) {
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
