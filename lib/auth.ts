export const COOKIE = "vs_auth";
// Browsers cap cookie lifetime at 400 days. The proxy renews it on every visit, so a session
// only ends when the user logs out (or stays unused for over a year).
const MAX_AGE = 60 * 60 * 24 * 400;
export const cookieOptions = () => ({ httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: MAX_AGE });

export type Role = "admin" | "shift";
export const ROLES: Role[] = ["admin", "shift"];
const PASSWORD_ENV: Record<Role, string> = { admin: "APP_PASSWORD", shift: "SHIFT_PASSWORD" };
export const passwordFor = (role: Role) => process.env[PASSWORD_ENV[role]] || "";

export async function sessionToken(password: string, role: Role = "admin") {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode("viennasuppliers-session-v1:" + role));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

const tokens = new Map<string, Promise<string>>(); // HMAC of a constant: compute once per instance
const tokenOf = (role: Role, pw: string) => {
  const k = role + pw;
  if (!tokens.has(k)) tokens.set(k, sessionToken(pw, role));
  return tokens.get(k)!;
};

/** Cookie value is "<role>.<token>"; returns the role it proves, or null. */
export async function verifySession(cookie: string | undefined): Promise<Role | null> {
  const [role, token = ""] = (cookie ?? "").split(".");
  if (!ROLES.includes(role as Role)) return null;
  const pw = passwordFor(role as Role);
  if (!pw || !token) return null;
  return safeEqual(token, await tokenOf(role as Role, pw)) ? (role as Role) : null;
}
export const makeSession = async (role: Role) => role + "." + (await tokenOf(role, passwordFor(role)));
