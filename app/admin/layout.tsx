"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "../../lib/supabase";

const links = [
  { name: "Dashboard", href: "/admin" },
  { name: "Enquiries", href: "/admin/enquiries" },
  { name: "Students", href: "/admin/students" },
  { name: "Classes", href: "/admin/classes" },
  { name: "Attendance", href: "/admin/attendance" },
  { name: "Announcements", href: "/admin/announcements" },
];

type GuardState = "checking" | "ok" | "forbidden" | "unconfigured";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === "/admin/login";
  const [state, setState] = useState<GuardState>(supabase ? "checking" : "unconfigured");
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (isLogin) return;
    const db = supabase;
    if (!db) return;
    let cancelled = false;

    async function check() {
      const { data } = await db!.auth.getSession();
      if (!data.session) {
        router.replace("/admin/login");
        return;
      }
      const { data: isAdmin, error } = await db!.rpc("is_admin");
      if (cancelled) return;
      setEmail(data.session.user.email ?? "");
      setState(!error && isAdmin === true ? "ok" : "forbidden");
    }
    void check();

    const { data: sub } = db.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") router.replace("/admin/login");
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [isLogin, router]);

  if (isLogin) return <>{children}</>;

  async function signOut() {
    await supabase?.auth.signOut();
    router.replace("/admin/login");
  }

  if (state === "unconfigured") {
    return (
      <main className="mx-auto min-h-[60vh] max-w-2xl px-5 py-16">
        <h1 className="serif text-3xl text-[#571c2b]">Admin is not configured</h1>
        <p className="mt-4 text-[#62564d]">
          Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
          <code>.env.local</code> and restart the server. See the README for full setup steps.
        </p>
      </main>
    );
  }

  if (state === "checking") {
    return <main className="flex min-h-[60vh] items-center justify-center text-[#571c2b]">Checking access…</main>;
  }

  if (state === "forbidden") {
    return (
      <main className="mx-auto min-h-[60vh] max-w-xl px-5 py-16 text-center">
        <h1 className="serif text-3xl text-[#571c2b]">No admin access</h1>
        <p className="mt-4 text-[#62564d]">
          {email ? <>You are signed in as <strong>{email}</strong>, which</> : "This account"} is not an
          administrator. Ask the academy to add you to the <code>admin_users</code> table.
        </p>
        <button onClick={signOut} className="mt-6 bg-[#571c2b] px-5 py-3 text-sm tracking-widest text-white">
          SIGN OUT
        </button>
      </main>
    );
  }

  return (
    <div className="min-h-[80vh] bg-[#f4ebdd] md:flex">
      <aside className="border-b border-[#b28a45]/30 bg-[#fffcf7] md:w-60 md:shrink-0 md:border-b-0 md:border-r">
        <div className="px-5 pb-3 pt-6">
          <p className="text-xs tracking-[.3em] text-[#b28a45]">STAFF AREA</p>
          <p className="mt-1 truncate text-xs text-[#62564d]" title={email}>
            {email}
          </p>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible">
          {links.map((l) => {
            const active = l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`whitespace-nowrap px-3 py-2.5 text-sm transition ${
                  active ? "bg-[#571c2b] text-white" : "text-[#571c2b] hover:bg-[#efe2d0]"
                }`}
              >
                {l.name}
              </Link>
            );
          })}
          <button
            onClick={signOut}
            className="whitespace-nowrap px-3 py-2.5 text-left text-sm text-[#62564d] hover:bg-[#efe2d0] md:mt-4"
          >
            Sign out
          </button>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 px-5 py-8 md:px-10">{children}</main>
    </div>
  );
}
