import Image from "next/image";
import { sql } from "@/lib/db";
import { getSession, isAdmin } from "@/lib/session";
import Santa from "./Santa";
export const instant = false;
export default async function Home() {
  const { email } = await getSession();
  // Emails are not selected for the list, so they never reach the browser
  const students = (await sql`select id, name from students order by name`) as { id: number; name: string }[];
  const [me] = email
    ? await sql`select s.name, r.name as drawn from students s
        left join students r on r.id = s.recipient_id and s.drawn_at is not null
        where s.email = ${email}`
    : [];

  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-black font-[family-name:var(--font-gloria-hallelujah)] text-white">
      <main className="flex flex-1 w-full flex-col justify-center py-32 px-6">
        <h1 className="text-3xl font-bold mb-4 self-center text-center">
          Ho Ho Ho! I hope you&apos;re ready for Secret Santa
        </h1>
        {!me && (
          <h2 className="text-3xl font-bold mb-4 self-center text-center">Login to draw!</h2>
        )}
        <Image className="self-center" src="/cropped-santa (1).svg" alt="Santa" width={400} height={200} priority />
        <Santa
          key={email ?? "guest"}
          students={students}
          me={me ? { name: me.name, drawn: me.drawn } : null}
          admin={!!email && isAdmin(email)}
        />
      </main>
      <p className="justify-self-end my-10 text-sm text-gray-500">
        pls dont judge i made this overnight - your fav cr
      </p>
    </div>
  );
}
