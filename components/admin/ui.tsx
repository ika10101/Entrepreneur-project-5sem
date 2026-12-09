"use client";

import { useEffect, type ReactNode } from "react";
import { supabase } from "../../lib/supabase";

export const PROGRAMMES = ["Bharatanatyam", "Mohiniyattam"];
export const ENQUIRY_STATUSES = ["New", "Contacted", "Follow-up Required", "Admitted", "Closed"];
export const ATTENDANCE_STATUSES = ["Present", "Absent", "Late", "Excused"];

export const inputClass =
  "mt-1 w-full border border-[#c9b99f] bg-white p-2.5 text-sm outline-none focus:border-[#b28a45]";
export const btnPrimary =
  "bg-[#571c2b] px-4 py-2.5 text-sm tracking-wide text-white transition hover:bg-[#713447] disabled:opacity-60";
export const btnSecondary =
  "border border-[#571c2b] px-4 py-2.5 text-sm text-[#571c2b] transition hover:bg-[#efe2d0] disabled:opacity-60";
export const btnDanger =
  "border border-red-700 px-3 py-2 text-sm text-red-700 transition hover:bg-red-50 disabled:opacity-60";
export const btnLink = "text-sm text-[#571c2b] underline-offset-2 hover:underline";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="serif text-3xl text-[#571c2b] md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-[#62564d]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm text-[#3d332e]">
      {label}
      {children}
    </label>
  );
}

export function Notice({ kind, children, onClose }: { kind: "error" | "success"; children: ReactNode; onClose?: () => void }) {
  if (!children) return null;
  const cls =
    kind === "error"
      ? "border-red-200 bg-red-50 text-red-800"
      : "border-green-200 bg-green-50 text-green-800";
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`mb-5 flex items-start justify-between gap-4 border p-3 text-sm ${cls}`}>
      <span>{children}</span>
      {onClose && (
        <button onClick={onClose} aria-label="Dismiss" className="text-lg leading-none">
          ×
        </button>
      )}
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/40 p-4 md:p-10" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-lg border border-[#b28a45]/40 bg-[#fffcf7] p-6 shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="serif text-2xl text-[#571c2b]">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="text-2xl leading-none text-[#571c2b]">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function StatCard({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="border border-[#b28a45]/40 bg-white p-5">
      <p className="text-xs uppercase tracking-widest text-[#997747]">{label}</p>
      <p className="serif mt-2 text-3xl text-[#571c2b]">{value}</p>
      {hint && <p className="mt-1 text-xs text-[#62564d]">{hint}</p>}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="border border-dashed border-[#c9b99f] bg-white/60 p-8 text-center text-sm text-[#62564d]">{children}</div>;
}

export function StatusBadge({ status }: { status: string }) {
  const colours: Record<string, string> = {
    New: "bg-[#571c2b] text-white",
    Contacted: "bg-blue-100 text-blue-900",
    "Follow-up Required": "bg-amber-100 text-amber-900",
    Admitted: "bg-green-100 text-green-900",
    Closed: "bg-gray-200 text-gray-700",
    Present: "bg-green-100 text-green-900",
    Absent: "bg-red-100 text-red-900",
    Late: "bg-amber-100 text-amber-900",
    Excused: "bg-gray-200 text-gray-700",
    Published: "bg-green-100 text-green-900",
    Draft: "bg-gray-200 text-gray-700",
    Active: "bg-green-100 text-green-900",
    Inactive: "bg-gray-200 text-gray-700",
  };
  return <span className={`inline-block px-2 py-0.5 text-xs font-medium ${colours[status] ?? "bg-gray-100 text-gray-800"}`}>{status}</span>;
}

/** Formats a date (YYYY-MM-DD) or timestamp for display. */
export function formatDate(value: string | null | undefined, withTime = false) {
  if (!value) return "—";
  const d = new Date(value.length === 10 ? value + "T00:00:00" : value);
  return withTime
    ? d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/** Today's date as YYYY-MM-DD in local time. */
export function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

/** Calls one of the /api/admin routes with the signed-in admin's access token. */
export async function adminFetch(path: string, init: RequestInit = {}) {
  const { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
  const token = data.session?.access_token;
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
  return json;
}

/** Downloads rows as a CSV file. */
export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
