"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "daftar">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    if (password.length < 6) return setMsg({ ok: false, text: "Password minimal 6 karakter." });
    setBusy(true);
    setMsg(null);
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg({ ok: false, text: "Email atau password salah." });
      else router.push("/");
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { channel_name: name.trim() || email.split("@")[0] } },
      });
      if (error) setMsg({ ok: false, text: error.message });
      else setMsg({ ok: true, text: "Akun dibuat. Cek email kamu untuk konfirmasi, lalu masuk." });
    }
    setBusy(false);
  }

  return (
    <div className="glass mx-auto mt-6 w-full max-w-md rounded-2xl p-6">
      <h1 className="mb-1 text-xl font-semibold tracking-[-0.035em]">{mode === "login" ? "Masuk" : "Buat akun"}</h1>
      <p className="muted mb-5 text-sm">
        {mode === "login" ? "Masuk untuk upload dan menyukai video." : "Akun baru otomatis punya channel sendiri."}
      </p>

      {!supabase ? (
        <p className="rounded-xl bg-fg/5 p-3 text-sm">
          Login belum aktif karena Supabase belum disambungkan. Ikuti langkah di <code>README.md</code>.
        </p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3">
          {mode === "daftar" && (
            <input className="field" placeholder="Nama channel" value={name} onChange={(e) => setName(e.target.value)} />
          )}
          <input className="field" type="email" required placeholder="nama@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="field" type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          {msg && <p className={`text-sm ${msg.ok ? "text-emerald-500" : "text-red-500"}`}>{msg.text}</p>}
          <button className="btn-pri justify-center" disabled={busy}>
            {busy ? "Memproses…" : mode === "login" ? "Masuk" : "Daftar"}
          </button>
        </form>
      )}

      <button
        className="muted mt-4 text-sm hover:text-fg"
        onClick={() => {
          setMode(mode === "login" ? "daftar" : "login");
          setMsg(null);
        }}
      >
        {mode === "login" ? "Belum punya akun? Daftar" : "Sudah punya akun? Masuk"}
      </button>
    </div>
  );
}
