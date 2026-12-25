"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, cookieOptions, safeEqual, sessionToken } from "./auth";

// Best-effort throttle: failed attempts per client IP, kept in memory of this server instance.
const fails = new Map<string, { n: number; t: number }>();
const WINDOW = 10 * 60_000, MAX_FAILS = 8;

export async function login(_: string | null, fd: FormData) {
  const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const prev = fails.get(ip);
  const recent = prev && Date.now() - prev.t < WINDOW ? prev : undefined;
  if (recent && recent.n >= MAX_FAILS) return "Πάρα πολλές προσπάθειες";
  const pw = process.env.APP_PASSWORD;
  const token = pw ? await sessionToken(pw) : "";
  if (!pw || !safeEqual(await sessionToken(String(fd.get("password") ?? "")), token)) {
    fails.set(ip, { n: (recent?.n ?? 0) + 1, t: recent?.t ?? Date.now() });
    await new Promise((r) => setTimeout(r, 800));
    return "Λάθος κωδικός";
  }
  fails.delete(ip);
  (await cookies()).set(COOKIE, token, cookieOptions());
  redirect("/");
}

export async function logout() {
  (await cookies()).delete(COOKIE);
  redirect("/login");
}
