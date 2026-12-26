import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { addStudent, importExcel, removeStudent, startDraw, resetDraw } from "./actions";

const input = "rounded border border-gray-400 bg-transparent p-2";
const button = "rounded bg-emerald-800 px-4 py-2 text-white";
export const instant = false;

export default async function Admin({ searchParams }: {
  searchParams: Promise<{ msg?: string }>;
}) {
  await requireAdmin();
  
  const { msg } = await searchParams;
  const students = await sql`select id, name, email, drawn_at,
    recipient_id is not null as assigned from students order by drawn_at is not null, name`;
  const started = students.some((s) => s.assigned);
  const drawn = students.filter((s) => s.drawn_at).length;

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">Secret Santa admin</h1>
      {msg && <p role="status">{msg}</p>}
      <p className="text-4xl font-bold">{drawn} of {students.length} drawn</p>

      {!started ? (
        <>
          <form action={addStudent} className="flex flex-wrap gap-2">
            <input name="name" required placeholder="Name" className={input} />
            <input name="email" type="email" required placeholder="Email" className={input} />
            <button className={button}>Add student</button>
          </form>
          <form action={importExcel} className="flex flex-wrap items-center gap-2">
            <input name="file" type="file" accept=".xlsx" required aria-label="Excel file" />
            <button className={button}>Import Excel</button>
          </form>
          <form action={startDraw}><button className={button}>Start draw</button></form>
        </>
      ) : (
        <form action={resetDraw} className="flex flex-wrap items-center gap-3">
          <label><input type="checkbox" required /> Erase all pairs</label>
          <button className="rounded bg-red-700 px-4 py-2 text-white">Reset draw</button>
        </form>
      )}

      <ul className="divide-y divide-gray-300">
        {students.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-3 py-2">
            <span className="break-all">{s.name}<br /><small>{s.email}</small></span>
            {started ? (
              <span>{s.drawn_at ? "Drawn" : "Not yet"}</span>
            ) : (
              <form action={removeStudent}>
                <input type="hidden" name="id" value={s.id} />
                <button className="underline">Remove</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
