"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";
import {
  Empty, Field, Modal, Notice, PROGRAMMES, PageHeader, StatusBadge, btnLink, btnPrimary, btnSecondary, inputClass,
} from "../../../components/admin/ui";

type ClassRow = {
  id: string;
  title: string;
  programme: string;
  instructor: string | null;
  schedule: string | null;
  location: string | null;
  active: boolean;
};
type Draft = Omit<ClassRow, "id"> & { id?: string };
const blank: Draft = { title: "", programme: PROGRAMMES[0], instructor: "", schedule: "", location: "", active: true };

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    const [c, e] = await Promise.all([
      supabase.from("student_classes").select("*").order("active", { ascending: false }).order("title"),
      supabase.from("student_class_enrollments").select("class_id"),
    ]);
    if (c.error || e.error) setError((c.error || e.error)!.message);
    setClasses((c.data ?? []) as ClassRow[]);
    const tally: Record<string, number> = {};
    for (const r of (e.data ?? []) as { class_id: string }[]) tally[r.class_id] = (tally[r.class_id] ?? 0) + 1;
    setCounts(tally);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load().then(() => {
      if (new URLSearchParams(window.location.search).get("new")) {
        setDraft({ ...blank });
        window.history.replaceState(null, "", "/admin/classes");
      }
    });
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !draft) return;
    setBusy(true);
    const row = {
      title: draft.title.trim(),
      programme: draft.programme,
      instructor: draft.instructor?.trim() || null,
      schedule: draft.schedule?.trim() || null,
      location: draft.location?.trim() || null,
      active: draft.active,
    };
    const { error } = draft.id
      ? await supabase.from("student_classes").update(row).eq("id", draft.id)
      : await supabase.from("student_classes").insert(row);
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSuccess(draft.id ? "Class updated." : "Class created. Enrol students from the Students page.");
    setDraft(null);
    void load();
  }

  async function remove(c: ClassRow) {
    if (!supabase) return;
    if (!confirm(`Delete “${c.title}”? All enrolments and attendance records for this class will be deleted too.\n\nTip: mark it inactive instead to keep the history.`)) return;
    const { error } = await supabase.from("student_classes").delete().eq("id", c.id);
    if (error) setError(error.message);
    else {
      setSuccess("Class deleted.");
      void load();
    }
  }

  const programmeOptions = draft ? Array.from(new Set([...PROGRAMMES, draft.programme])) : PROGRAMMES;

  return (
    <>
      <PageHeader
        title="Classes"
        subtitle="Classes students can be enrolled in. Enrolled students see these in their portal."
        actions={<button className={btnPrimary} onClick={() => setDraft({ ...blank })}>+ New class</button>}
      />
      <Notice kind="error" onClose={() => setError("")}>{error}</Notice>
      <Notice kind="success" onClose={() => setSuccess("")}>{success}</Notice>

      {loading ? (
        <p>Loading…</p>
      ) : classes.length === 0 ? (
        <Empty>No classes yet. Create one to start enrolling students and marking attendance.</Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {classes.map((c) => (
            <article key={c.id} className={`border border-[#b28a45]/40 bg-white p-5 ${c.active ? "" : "opacity-70"}`}>
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs tracking-widest text-[#b28a45]">{c.programme.toUpperCase()}</p>
                <StatusBadge status={c.active ? "Active" : "Inactive"} />
              </div>
              <h3 className="serif mt-2 text-2xl text-[#571c2b]">{c.title}</h3>
              <dl className="mt-3 space-y-1 text-sm text-[#3d332e]">
                <div><dt className="inline text-[#8a715d]">Instructor: </dt><dd className="inline">{c.instructor || "—"}</dd></div>
                <div><dt className="inline text-[#8a715d]">Schedule: </dt><dd className="inline">{c.schedule || "—"}</dd></div>
                <div><dt className="inline text-[#8a715d]">Location: </dt><dd className="inline">{c.location || "—"}</dd></div>
                <div><dt className="inline text-[#8a715d]">Students enrolled: </dt><dd className="inline">{counts[c.id] ?? 0}</dd></div>
              </dl>
              <div className="mt-4 flex gap-4">
                <button className={btnLink} onClick={() => setDraft({ ...c })}>Edit</button>
                <button className="text-sm text-red-700 hover:underline" onClick={() => remove(c)}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {draft && (
        <Modal title={draft.id ? "Edit class" : "New class"} onClose={() => setDraft(null)}>
          <form onSubmit={save} className="space-y-4">
            <Field label="Title *">
              <input required maxLength={120} placeholder="e.g. Bharatanatyam – Beginners" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Programme *">
              <select value={draft.programme} onChange={(e) => setDraft({ ...draft, programme: e.target.value })} className={inputClass}>
                {programmeOptions.map((p) => <option key={p}>{p}</option>)}
              </select>
            </Field>
            <Field label="Instructor">
              <input maxLength={100} value={draft.instructor ?? ""} onChange={(e) => setDraft({ ...draft, instructor: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Schedule">
              <input maxLength={120} placeholder="e.g. Sat & Sun, 10:00–11:30 am" value={draft.schedule ?? ""} onChange={(e) => setDraft({ ...draft, schedule: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Location">
              <input maxLength={120} value={draft.location ?? ""} onChange={(e) => setDraft({ ...draft, location: e.target.value })} className={inputClass} />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />
              Active (shown to enrolled students and available for attendance)
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className={btnSecondary} onClick={() => setDraft(null)}>Cancel</button>
              <button disabled={busy} className={btnPrimary}>{busy ? "Saving…" : "Save class"}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
