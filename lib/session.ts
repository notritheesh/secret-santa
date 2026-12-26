import { getIronSession } from "iron-session";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function getSession() {
  await io();
  return getIronSession<{ email?: string }>(await cookies(), {
    cookieName: "santa",
    password: process.env.SESSION_SECRET!,
    ttl: 60 * 60 * 24 * 30,
    cookieOptions: { secure: process.env.NODE_ENV === "production" },
  });
}

export const isAdmin = (email: string) =>
  email === process.env.ADMIN_EMAIL!.toLowerCase();

export async function requireAdmin() {
  const { email } = await getSession();
  if (!email || !isAdmin(email)) redirect("/");
}
