"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  // Already signed in as an admin? Go straight to the dashboard.
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) return;
      const { data: isAdmin } = await supabase!.rpc("is_admin");
      if (isAdmin === true) router.replace("/admin");
    });
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) {
      setError("Supabase is not configured. Add the environment variables first.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError) {
      setBusy(false);
      setError(signInError.message);
      return;
    }
    const { data: isAdmin, error: roleError } = await supabase.rpc("is_admin");
    if (roleError || isAdmin !== true) {
      await supabase.auth.signOut();
      setBusy(false);
      setError(
        roleError
          ? "Could not verify admin access. Has supabase/schema.sql been run?"
          : "This account does not have admin access."
      );
      return;
    }
    router.replace("/admin");
  }

  return (
    <main className="flex min-h-[75vh] items-center justify-center px-5 py-16">
      <form onSubmit={submit} className="w-full max-w-md border border-[#b28a45]/40 bg-white/60 p-8">
        <p className="text-xs tracking-[.3em] text-[#b28a45]">STAFF ACCESS</p>
        <h1 className="serif mt-3 text-3xl text-[#571c2b]">Admin login</h1>
        <label className="mt-7 block text-sm">
          Email
          <input
            required
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 w-full border border-[#c9b99f] bg-white p-3"
          />
        </label>
        <label className="mt-4 block text-sm">
          Password
          <input
            required
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2 w-full border border-[#c9b99f] bg-white p-3"
          />
        </label>
        <button disabled={busy} className="mt-6 w-full bg-[#571c2b] p-4 text-sm tracking-widest text-white disabled:opacity-60">
          {busy ? "SIGNING IN…" : "SIGN IN"}
        </button>
        {error && (
          <p role="alert" className="mt-4 text-sm text-red-700">
            {error}
          </p>
        )}
      </form>
    </main>
  );
}
