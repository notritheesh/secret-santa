"use server";
import { randomInt } from "crypto";
import { redirect } from "next/navigation";
import { readSheet } from "read-excel-file/node";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

const done = (msg: string) => redirect(`/admin?${new URLSearchParams({ msg })}`);
const started = async () =>
  (await sql`select 1 from students where recipient_id is not null limit 1`).length > 0;

async function insert(name: string, email: string) {
  name = name.trim();
  email = email.trim().toLowerCase();
  if (!name || !email.includes("@")) return 0;
  const rows = await sql`insert into students (name, email) values (${name}, ${email})
    on conflict (email) do nothing returning id`;
  return rows.length;
}

export async function addStudent(form: FormData) {
  await requireAdmin();
  if (await started()) done("The draw has started, so the list is locked.");
  const n = await insert(String(form.get("name")), String(form.get("email")));
  done(n ? "Student added." : "Not added: duplicate or invalid.");
}

export async function importExcel(form: FormData) {
  await requireAdmin();
  if (await started()) done("The draw has started, so the list is locked.");
  const file = form.get("file") as File;
  const rows = await readSheet(Buffer.from(await file.arrayBuffer()));
  let n = 0;
  for (const [name, email] of rows)
    n += await insert(String(name ?? ""), String(email ?? ""));
  done(`Added ${n} students.`);
}

export async function removeStudent(form: FormData) {
  await requireAdmin();
  if (await started()) done("The draw has started, so the list is locked.");
  await sql`delete from students where id = ${Number(form.get("id"))}`;
  done("Student removed.");
}

export async function startDraw() {
  await requireAdmin();
  const ids = (await sql`select id from students`).map((r) => r.id as number);
  if (ids.length < 3) done("Add at least 3 students first.");
  for (let i = ids.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  const targets = ids.map((_, i) => ids[(i + 1) % ids.length]);
  await sql`update students s set recipient_id = p.target
    from unnest(${ids}::int[], ${targets}::int[]) as p(id, target)
    where s.id = p.id
      and not exists (select 1 from students where recipient_id is not null)`;
  done("The draw is open.");
}

export async function resetDraw() {
  await requireAdmin();
  await sql`update students set recipient_id = null, drawn_at = null`;
  done("Draw reset.");
}
