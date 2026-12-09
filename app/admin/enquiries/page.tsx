"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../../lib/supabase";
import {
  ENQUIRY_STATUSES, Empty, Notice, PageHeader, StatusBadge, btnDanger, btnLink, btnSecondary,
  downloadCsv, formatDate, inputClass,
} from "../../../components/admin/ui";

type Enquiry = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  programme: string;
  message: string | null;
  status: string;
  notes: string | null;
  created_at: string;
};

function without<T>(obj: Record<number, T>, key: number) {
  const copy = { ...obj };
  delete copy[key];
  return copy;
}

export default function EnquiriesPage() {
  const [items, setItems] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [noteDrafts, setNoteDrafts] = useState<Record<number, string>>({});

  async function load() {
    if (!supabase) return;
    const { data, error } = await supabase.from("enquiries").select("*").order("created_at", { ascending: false });
    if (error) setError(error.message);
    else setItems((data ?? []) as Enquiry[]);
    setLoading(false);
  }
  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(
      (x) =>
        (statusFilter === "All" || x.status === statusFilter) &&
        (!q || [x.name, x.email, x.phone, x.programme, x.message].some((v) => v?.toLowerCase().includes(q)))
    );
  }, [items, search, statusFilter]);

  async function update(id: number, patch: Partial<Enquiry>, message: string) {
    if (!supabase) return;
    setError("");
    const { error } = await supabase
      .from("enquiries")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) {
      setError(error.message);
      return false;
    }
    setItems((old) => old.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    setSuccess(message);
    return true;
  }

  async function saveNote(id: number) {
    const notes = (noteDrafts[id] ?? "").trim() || null;
    if (await update(id, { notes }, "Note saved.")) {
      setNoteDrafts((d) => without(d, id));
    }
  }

  async function remove(x: Enquiry) {
    if (!supabase || !confirm(`Delete the enquiry from ${x.name}? This cannot be undone.`)) return;
    const { error } = await supabase.from("enquiries").delete().eq("id", x.id);
    if (error) setError(error.message);
    else {
      setItems((old) => old.filter((i) => i.id !== x.id));
      setSuccess("Enquiry deleted.");
    }
  }

  const counts = useMemo(() => {
    const c: Record<string, number> = { All: items.length };
    for (const s of ENQUIRY_STATUSES) c[s] = items.filter((x) => x.status === s).length;
    return c;
  }, [items]);

  return (
    <>
      <PageHeader
        title="Enquiries"
        subtitle="Enquiries submitted through the website's admission and contact forms."
        actions={
          <button
            className={btnSecondary}
            disabled={!filtered.length}
            onClick={() =>
              downloadCsv(
                `enquiries-${new Date().toISOString().slice(0, 10)}.csv`,
                filtered.map(({ id, created_at, name, email, phone, programme, status, message, notes }) => ({
                  id, created_at, name, email, phone, programme, status, message, notes,
                }))
              )
            }
          >
            Export CSV
          </button>
        }
      />
      <Notice kind="error" onClose={() => setError("")}>{error}</Notice>
      <Notice kind="success" onClose={() => setSuccess("")}>{success}</Notice>

      <div className="mb-5 flex flex-wrap gap-2">
        {["All", ...ENQUIRY_STATUSES].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-2 text-sm ${
              statusFilter === s ? "bg-[#571c2b] text-white" : "border border-[#c9b99f] bg-white text-[#571c2b]"
            }`}
          >
            {s} <span className="opacity-70">({counts[s] ?? 0})</span>
          </button>
        ))}
      </div>
      <input
        type="search"
        placeholder="Search name, email, phone or message…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className={`${inputClass} mb-6 max-w-md`}
      />

      {loading ? (
        <p>Loading…</p>
      ) : filtered.length === 0 ? (
        <Empty>{items.length ? "No enquiries match your filters." : "No enquiries have been submitted yet."}</Empty>
      ) : (
        <div className="space-y-4">
          {filtered.map((x) => {
            const draft = noteDrafts[x.id];
            return (
              <article key={x.id} className="border border-[#b28a45]/40 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-[#571c2b]">{x.name}</h3>
                      <StatusBadge status={x.status} />
                    </div>
                    <p className="mt-1 text-sm">
                      <a className="hover:underline" href={`mailto:${x.email}`}>{x.email}</a>
                      {x.phone && (
                        <>
                          {" · "}
                          <a className="hover:underline" href={`tel:${x.phone}`}>{x.phone}</a>
                          {" · "}
                          <a
                            className="text-green-800 hover:underline"
                            target="_blank"
                            rel="noreferrer"
                            href={`https://wa.me/${x.phone.replace(/\D/g, "")}`}
                          >
                            WhatsApp
                          </a>
                        </>
                      )}
                    </p>
                    <p className="mt-2 text-sm text-[#62564d]">Programme: {x.programme}</p>
                    {x.message && <p className="mt-2 whitespace-pre-wrap text-sm">{x.message}</p>}
                    <p className="mt-2 text-xs text-[#8a715d]">Received {formatDate(x.created_at, true)}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <label className="text-sm">
                      Status
                      <select
                        value={x.status}
                        onChange={(e) => update(x.id, { status: e.target.value }, `Status changed to ${e.target.value}.`)}
                        className="mt-1 block border border-[#c9b99f] bg-white p-2"
                      >
                        {ENQUIRY_STATUSES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                    <Link
                      className={btnLink}
                      href={`/admin/students?${new URLSearchParams({
                        new: "1",
                        name: x.name,
                        email: x.email,
                        phone: x.phone ?? "",
                        programme: x.programme,
                        enquiry: String(x.id),
                      })}`}
                    >
                      Enrol as student →
                    </Link>
                    <button className={btnDanger} onClick={() => remove(x)}>
                      Delete
                    </button>
                  </div>
                </div>

                <div className="mt-4 border-t border-[#efe2d0] pt-3">
                  {draft === undefined ? (
                    <div className="flex flex-wrap items-start justify-between gap-3 text-sm">
                      <p className="whitespace-pre-wrap text-[#3d332e]">
                        <span className="text-xs uppercase tracking-widest text-[#997747]">Staff notes: </span>
                        {x.notes || <span className="text-[#8a715d]">none</span>}
                      </p>
                      <button className={btnLink} onClick={() => setNoteDrafts((d) => ({ ...d, [x.id]: x.notes ?? "" }))}>
                        {x.notes ? "Edit note" : "Add note"}
                      </button>
                    </div>
                  ) : (
                    <div>
                      <textarea
                        rows={3}
                        maxLength={2000}
                        value={draft}
                        onChange={(e) => setNoteDrafts((d) => ({ ...d, [x.id]: e.target.value }))}
                        className={inputClass}
                        placeholder="e.g. Called on Monday, trial class booked for Saturday"
                      />
                      <div className="mt-2 flex gap-2">
                        <button className={btnSecondary} onClick={() => saveNote(x.id)}>Save note</button>
                        <button className={btnLink} onClick={() => setNoteDrafts((d) => without(d, x.id))}>Cancel</button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
