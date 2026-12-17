import "server-only";
import { db } from "./db";
import { createSession } from "./session";
import { audit } from "./notify";

const safeNext = (next?: string) =>
  next && /^\/(portal|admin)(\/[\w\-./?=&%]*)?$/.test(next) && !next.includes("//") ? next : null;

/** Opens the session once every sign-in step has passed, and says where the person goes next. */
export async function finishSignIn(user: { id: string; role: string; mustChangePassword: boolean }, next?: string): Promise<string> {
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession(user.id);
  await audit(user.id, "login.ok");

  if (user.mustChangePassword) return "/portal/account?first=1";
  return safeNext(next) ?? (user.role === "ADMIN" ? "/admin" : "/portal");
}
