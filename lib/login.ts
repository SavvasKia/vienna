"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { auditStmt } from "./audit";
import { getRole } from "./session";
import { COOKIE, cookieOptions, makeSession, passwordFor, safeEqual, sessionToken, type Role } from "./auth";

// Best-effort throttle: failed attempts per client IP, kept in memory of this server instance.
const fails = new Map<string, { n: number; t: number }>();
const WINDOW = 10 * 60_000, MAX_FAILS = 8;

export async function login(_: string | null, fd: FormData) {
  const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const prev = fails.get(ip);
  const recent = prev && Date.now() - prev.t < WINDOW ? prev : undefined;
  if (recent && recent.n >= MAX_FAILS) return "Πάρα πολλές προσπάθειες";
  const role: Role = fd.get("role") === "shift" ? "shift" : "admin";
  const pw = passwordFor(role);
  if (!pw || !safeEqual(await sessionToken(String(fd.get("password") ?? "")), await sessionToken(pw))) {
    await auditStmt(role, { action: "login.failed", entity: "session", label: "Αποτυχημένη είσοδος" });
    fails.set(ip, { n: (recent?.n ?? 0) + 1, t: recent?.t ?? Date.now() });
    await new Promise((r) => setTimeout(r, 800));
    return "Λάθος κωδικός";
  }
  fails.delete(ip);
  await auditStmt(role, { action: "login", entity: "session", label: "Είσοδος" });
  (await cookies()).set(COOKIE, await makeSession(role), cookieOptions());
  redirect("/");
}

export async function logout() {
  const role = await getRole();
  if (role) await auditStmt(role, { action: "logout", entity: "session", label: "Έξοδος" });
  (await cookies()).delete(COOKIE);
  redirect("/login");
}
