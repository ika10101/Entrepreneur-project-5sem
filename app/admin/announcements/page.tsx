"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";
import {
  Empty, Field, Modal, Notice, PageHeader, StatusBadge, btnLink, btnPrimary, btnSecondary, formatDate, inputClass,
} from "../../../components/admin/ui";

type Announcement = { id: string; title: string; body: string; published: boolean; created_at: string };
type Draft = { id?: string; title: string; body: string; published: boolean };

export default function AnnouncementsPage() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.from("student_announcements").select("*").order("created_at", { ascending: false });
    if (error) setError(error.message);
    setItems((data ?? []) as Announcement[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load().then(() => {
      if (new URLSearchParams(window.location.search).get("new")) {
        setDraft({ title: "", body: "", published: true });
        window.history.replaceState(null, "", "/admin/announcements");
      }
    });
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !draft) return;
    setBusy(true);
    const row = { title: draft.title.trim(), body: draft.body.trim(), published: draft.published };
    const { error } = draft.id
      ? await supabase.from("student_announcements").update(row).eq("id", draft.id)
      : await supabase.from("student_announcements").insert(row);
    setBusy(false);
    if (error) return setError(error.message);
    setSuccess(row.published ? "Announcement saved and visible to students." : "Announcement saved as a draft.");
    setDraft(null);
    void load();
  }

  async function togglePublished(a: Announcement) {
    if (!supabase) return;
    const { error } = await supabase.from("student_announcements").update({ published: !a.published }).eq("id", a.id);
    if (error) return setError(error.message);
    setItems((old) => old.map((x) => (x.id === a.id ? { ...x, published: !a.published } : x)));
    setSuccess(a.published ? "Announcement hidden from students." : "Announcement published.");
  }

  async function remove(a: Announcement) {
    if (!supabase || !confirm(`Delete “${a.title}”?`)) return;
    const { error } = await supabase.from("student_announcements").delete().eq("id", a.id);
    if (error) return setError(error.message);
    setItems((old) => old.filter((x) => x.id !== a.id));
    setSuccess("Announcement deleted.");
  }

  return (
    <>
      <PageHeader
        title="Announcements"
        subtitle="Published announcements appear in every student's portal."
        actions={<button className={btnPrimary} onClick={() => setDraft({ title: "", body: "", published: true })}>+ New announcement</button>}
      />
      <Notice kind="error" onClose={() => setError("")}>{error}</Notice>
      <Notice kind="success" onClose={() => setSuccess("")}>{success}</Notice>

      {loading ? (
        <p>Loading…</p>
      ) : items.length === 0 ? (
        <Empty>No announcements yet.</Empty>
      ) : (
        <div className="space-y-4">
          {items.map((a) => (
            <article key={a.id} className="border-l-4 border-[#b28a45] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={a.published ? "Published" : "Draft"} />
                    <span className="text-xs text-[#8a715d]">{formatDate(a.created_at, true)}</span>
                  </div>
                  <h3 className="serif mt-2 text-2xl text-[#571c2b]">{a.title}</h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#3d332e]">{a.body}</p>
                </div>
                <div className="flex gap-4">
                  <button className={btnLink} onClick={() => togglePublished(a)}>{a.published ? "Unpublish" : "Publish"}</button>
                  <button className={btnLink} onClick={() => setDraft({ ...a })}>Edit</button>
                  <button className="text-sm text-red-700 hover:underline" onClick={() => remove(a)}>Delete</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {draft && (
        <Modal title={draft.id ? "Edit announcement" : "New announcement"} onClose={() => setDraft(null)}>
          <form onSubmit={save} className="space-y-4">
            <Field label="Title *">
              <input required maxLength={150} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Message *">
              <textarea required rows={7} maxLength={4000} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} className={inputClass} />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={draft.published} onChange={(e) => setDraft({ ...draft, published: e.target.checked })} />
              Publish now (visible to students)
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" className={btnSecondary} onClick={() => setDraft(null)}>Cancel</button>
              <button disabled={busy} className={btnPrimary}>{busy ? "Saving…" : "Save"}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
