"use server";
import { createHmac, randomInt } from "crypto";
import { sql } from "@/lib/db";
import { sendMail } from "@/lib/mail";
import { getSession, isAdmin } from "@/lib/session";

const hash = (s: string) =>
  createHmac("sha256", process.env.SESSION_SECRET!).update(s).digest("hex");

// id is a student's id, or "admin"
export async function sendCode(id: string, rawEmail: string) {
  const email = rawEmail.trim().toLowerCase();
  const match =
    id === "admin"
      ? isAdmin(email)
      : (await sql`select 1 from students where id = ${Number(id)} and email = ${email}`).length > 0;
  if (!match) return { ok: false, msg: "That email doesn’t match the name." };

  const code = String(randomInt(100000, 1000000));
  const saved = await sql`
    insert into otps (email, code_hash, expires_at)
    values (${email}, ${hash(email + code)}, now() + interval '10 minutes')
    on conflict (email) do update set
      code_hash = excluded.code_hash, expires_at = excluded.expires_at,
      attempts = 0, last_sent = now(),
      sends = case when otps.window_start < now() - interval '1 hour' then 1 else otps.sends + 1 end,
      window_start = case when otps.window_start < now() - interval '1 hour' then now() else otps.window_start end
    where otps.last_sent < now() - interval '60 seconds'
      and (otps.sends < 5 or otps.window_start < now() - interval '1 hour')
    returning email`;
  if (!saved.length) return { ok: false, msg: "Wait a while before asking for another code." };

  const sent = await sendMail(email, "Your Secret Santa code",
    `Your code is ${code}. It expires in 10 minutes.`);
  return { ok: sent, msg: sent ? "Code sent. Check spam too." : "Couldn’t send. Try again in a minute." };
}

export async function verifyCode(rawEmail: string, code: string) {
  const email = rawEmail.trim().toLowerCase();
  const [row] = await sql`
    update otps set attempts = attempts + 1
    where email = ${email} and attempts < 5 and expires_at > now()
    returning code_hash`;
  if (!row || row.code_hash !== hash(email + code.trim()))
    return { ok: false, msg: "Wrong or expired code." };

  await sql`update otps set expires_at = now() where email = ${email}`;
  const session = await getSession();
  session.email = email;
  await session.save();
  return { ok: true, msg: "" };
}

export async function draw() {
  const { email } = await getSession();
  if (!email) return { error: "Log in again." };

  // Only the first click matches, so the result and email happen once
  const first = await sql`
    update students set drawn_at = now()
    where email = ${email} and drawn_at is null and recipient_id is not null
    returning id`;

  const [row] = await sql`
    select r.name from students s join students r on r.id = s.recipient_id
    where s.email = ${email} and s.drawn_at is not null`;
  if (!row) return { error: "The draw hasn’t started yet." };

  const mailed = first.length
    ? await sendMail(email, "Your Secret Santa pick",
        `You drew ${row.name}. Keep it a secret!`)
    : true;
  return { name: row.name as string, mailed };
}

export async function logout() {
  (await getSession()).destroy();
}
