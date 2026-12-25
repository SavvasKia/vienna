import { cache } from "react";
import { cookies } from "next/headers";
import { COOKIE, verifySession, type Role } from "./auth";

/** Role of the current request's session (the proxy already rejects anonymous requests). */
export const getRole = cache(async (): Promise<Role | null> => verifySession((await cookies()).get(COOKIE)?.value));

/** Guard for every mutation: shift accounts are read-only. */
export async function requireAdmin(): Promise<Role> {
  const role = await getRole();
  if (role !== "admin") throw new Error("Μόνο ο διαχειριστής μπορεί να κάνει αλλαγές");
  return role;
}
