"use client";
import { useRef, useState, useTransition } from "react";
import { sendCode, verifyCode, draw, logout } from "./actions";

type Props = {
  students: { id: number; name: string }[];
  me: { name: string; drawn: string | null } | null;
  admin: boolean;
};

const input = "rounded border border-gray-400 bg-zinc-900 p-2";
const button = "rounded bg-emerald-800 px-4 py-2 text-white cursor-pointer disabled:opacity-50";
export const instant = false
export default function Santa({ students, me, admin }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [id, setId] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [msg, setMsg] = useState("");
  const [shown, setShown] = useState("");
  const [spinning, setSpinning] = useState(false);
  const [note, setNote] = useState("");
  const [busy, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = codeSent ? await verifyCode(email, code) : await sendCode(id, email);
      setMsg(res.msg);
      if (!codeSent && res.ok) setCodeSent(true);
    });
  }

  async function spin() {
    setSpinning(true);
    setNote("");
    const res = await draw();
    if (!res.name) {
      setNote(res.error!);
      setSpinning(false);
      return;
    }
    const names = students.map((s) => s.name).filter((n) => n !== me!.name);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const steps = still ? 0 : 30;
    for (let i = 0; i < steps; i++) {
      setShown(names[i % names.length]);
      await new Promise((r) => setTimeout(r, 60 + (i / steps) ** 3 * 340));
    }
    setShown(res.name);
    setSpinning(false);
    setNote(res.mailed
      ? "We’ve also emailed you this name."
      : "The email didn’t send, but your pick is saved. Log in any time to see it.");
  }

  const result = shown || me?.drawn;

  if (!me && !admin)
    return (
      <div className="flex flex-col items-center mt-4">
        <button className={button} onClick={() => dialog.current?.showModal()}>Login</button>
        <dialog ref={dialog} className="m-auto w-80 rounded-lg bg-zinc-900 p-6 text-white backdrop:bg-black/70">
          <form onSubmit={submit} className="flex flex-col gap-3">
            {!codeSent ? (
              <>
                <select className={input} required value={id} onChange={(e) => setId(e.target.value)} aria-label="Your name">
                  <option value="" disabled>Select your name</option>
                  {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  <option value="admin">Admin</option>
                </select>
                <input className={input} type="email" required placeholder="Your college email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </>
            ) : (
              <input className={input} required inputMode="numeric" maxLength={6} placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value)} />
            )}
            {msg && <p role="status">{msg}</p>}
            <button className={button} disabled={busy}>{codeSent ? "Verify code" : "Send code"}</button>
            {codeSent && <button type="button" className="underline" onClick={() => { setCodeSent(false); setCode(""); setMsg(""); }}>Back</button>}
            <button type="button" className="underline" onClick={() => dialog.current?.close()}>Close</button>
          </form>
        </dialog>
      </div>
    );

  return (
    <div className="flex flex-col items-center gap-4 mt-4 text-center">
      {me && <p>Hi {me.name}!</p>}
      {me && result && (
        <p className="text-4xl font-bold min-h-12">
          {!spinning && "You drew "}{result}
        </p>
      )}
      {me && !me.drawn && !shown && (
        <button className={button} disabled={spinning} onClick={spin}>Draw</button>
      )}
      {me && me.drawn && !shown && <p>You’ve already drawn.</p>}
      {note && <p role="status">{note}</p>}
      {admin && <a className="underline" href="/admin">Admin panel</a>}
      <button className="underline" onClick={async () => { await logout(); location.reload(); }}>Log out</button>
    </div>
  );
}
