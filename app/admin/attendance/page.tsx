"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../../lib/supabase";
import {
  ATTENDANCE_STATUSES, Empty, Field, Notice, PageHeader, StatusBadge, btnPrimary, btnSecondary, downloadCsv,
  formatDate, inputClass, today,
} from "../../../components/admin/ui";

type ClassRow = { id: string; title: string; programme: string; schedule: string | null };
type Student = { id: string; full_name: string; active: boolean };
type Mark = { status: string; notes: string };
type HistoryRow = { class_date: string; status: string };

export default function AttendancePage() {
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [classId, setClassId] = useState("");
  const [date, setDate] = useState(today());
  const [students, setStudents] = useState<Student[]>([]);
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!supabase) return;
    supabase
      .from("student_classes")
      .select("id,title,programme,schedule")
      .eq("active", true)
      .order("title")
      .then(({ data, error }) => {
        if (error) setError(error.message);
        const rows = (data ?? []) as ClassRow[];
        setClasses(rows);
        if (rows.length) setClassId((id) => id || rows[0].id);
      });
  }, []);

  // Load enrolled students + any existing marks for this class/date.
  useEffect(() => {
    const db = supabase;
    if (!db || !classId || !date) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setSuccess("");
      const { data: enrolled, error: enrolError } = await db
        .from("student_class_enrollments")
        .select("student_id, student_profiles(id, full_name, active)")
        .eq("class_id", classId);
      const [{ data: existing, error: markError }, { data: hist }] = await Promise.all([
        db.from("student_attendance").select("student_id,status,notes").eq("class_id", classId).eq("class_date", date),
        db.from("student_attendance").select("class_date,status").eq("class_id", classId).order("class_date", { ascending: false }).limit(1000),
      ]);
      if (cancelled) return;
      if (enrolError || markError) setError((enrolError || markError)!.message);

      const list = ((enrolled ?? []) as unknown as { student_profiles: Student | null }[])
        .map((r) => r.student_profiles)
        .filter((s): s is Student => !!s)
        .sort((a, b) => a.full_name.localeCompare(b.full_name));
      const existingRows = (existing ?? []) as { student_id: string; status: string; notes: string | null }[];
      const m: Record<string, Mark> = {};
      for (const s of list) m[s.id] = { status: "Present", notes: "" };
      for (const r of existingRows) m[r.student_id] = { status: r.status, notes: r.notes ?? "" };
      setStudents(list);
      setMarks(m);
      setSavedIds(new Set(existingRows.map((r) => r.student_id)));
      setHistory((hist ?? []) as HistoryRow[]);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [classId, date]);

  const sessions = useMemo(() => {
    const byDate = new Map<string, { present: number; total: number }>();
    for (const h of history) {
      const d = byDate.get(h.class_date) ?? { present: 0, total: 0 };
      d.total++;
      if (h.status === "Present" || h.status === "Late") d.present++;
      byDate.set(h.class_date, d);
    }
    return Array.from(byDate.entries()).slice(0, 10);
  }, [history]);

  const visible = students.filter((s) => s.active || savedIds.has(s.id));

  function setAll(status: string) {
    setMarks((m) => Object.fromEntries(Object.entries(m).map(([id, v]) => [id, { ...v, status }])));
  }

  async function save() {
    if (!supabase) return;
    setSaving(true);
    setError("");
    const rows = visible.map((s) => ({
      student_id: s.id,
      class_id: classId,
      class_date: date,
      status: marks[s.id].status,
      notes: marks[s.id].notes.trim() || null,
    }));
    const { error } = await supabase.from("student_attendance").upsert(rows, { onConflict: "student_id,class_id,class_date" });
    setSaving(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSavedIds(new Set(rows.map((r) => r.student_id)));
    setHistory((h) => [...rows.map((r) => ({ class_date: r.class_date, status: r.status })), ...h.filter((x) => x.class_date !== date)].sort((a, b) => b.class_date.localeCompare(a.class_date)));
    setSuccess(`Attendance saved for ${rows.length} student${rows.length === 1 ? "" : "s"} on ${formatDate(date)}.`);
  }

  async function exportClass() {
    if (!supabase || !classId) return;
    const { data, error } = await supabase
      .from("student_attendance")
      .select("class_date,status,notes,student_profiles(full_name,email)")
      .eq("class_id", classId)
      .order("class_date", { ascending: false });
    if (error) return setError(error.message);
    const title = classes.find((c) => c.id === classId)?.title ?? "class";
    downloadCsv(
      `attendance-${title.replace(/\W+/g, "-").toLowerCase()}.csv`,
      ((data ?? []) as unknown as { class_date: string; status: string; notes: string | null; student_profiles: { full_name: string; email: string } | null }[]).map((r) => ({
        date: r.class_date, student: r.student_profiles?.full_name, email: r.student_profiles?.email, status: r.status, notes: r.notes,
      }))
    );
  }

  const alreadyMarked = savedIds.size > 0;

  return (
    <>
      <PageHeader
        title="Attendance"
        subtitle="Pick a class and date, mark each enrolled student, then save. Students see this in their portal."
        actions={<button className={btnSecondary} disabled={!classId} onClick={exportClass}>Export class CSV</button>}
      />
      <Notice kind="error" onClose={() => setError("")}>{error}</Notice>
      <Notice kind="success" onClose={() => setSuccess("")}>{success}</Notice>

      {classes.length === 0 ? (
        <Empty>There are no active classes. Create a class and enrol students first.</Empty>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1fr_280px]">
          <section>
            <div className="mb-5 grid gap-4 border border-[#b28a45]/40 bg-white p-5 sm:grid-cols-2">
              <Field label="Class">
                <select value={classId} onChange={(e) => setClassId(e.target.value)} className={inputClass}>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.title} ({c.programme})</option>
                  ))}
                </select>
              </Field>
              <Field label="Date">
                <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} className={inputClass} />
              </Field>
            </div>

            {loading ? (
              <p>Loading…</p>
            ) : visible.length === 0 ? (
              <Empty>No students are enrolled in this class. Enrol students from the Students page.</Empty>
            ) : (
              <>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-[#62564d]">
                    {alreadyMarked ? "Attendance was already saved for this date — changes will update it." : "Not yet marked for this date."}
                  </p>
                  <div className="flex gap-2 text-sm">
                    <span className="self-center text-[#62564d]">Mark all:</span>
                    {ATTENDANCE_STATUSES.slice(0, 2).map((s) => (
                      <button key={s} className="border border-[#c9b99f] bg-white px-3 py-1.5" onClick={() => setAll(s)}>{s}</button>
                    ))}
                  </div>
                </div>
                <div className="overflow-x-auto border border-[#b28a45]/40 bg-white">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#571c2b] text-white">
                      <tr>
                        <th className="p-3">Student</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((s) => (
                        <tr key={s.id} className="border-b border-[#efe2d0]">
                          <td className="p-3 font-medium text-[#571c2b]">{s.full_name}</td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={`Status for ${s.full_name}`}>
                              {ATTENDANCE_STATUSES.map((st) => (
                                <button
                                  key={st}
                                  role="radio"
                                  aria-checked={marks[s.id]?.status === st}
                                  onClick={() => setMarks((m) => ({ ...m, [s.id]: { ...m[s.id], status: st } }))}
                                  className={`px-2.5 py-1.5 text-xs ${
                                    marks[s.id]?.status === st ? "bg-[#571c2b] text-white" : "border border-[#c9b99f] bg-white text-[#3d332e]"
                                  }`}
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </td>
                          <td className="p-3">
                            <input
                              maxLength={300}
                              value={marks[s.id]?.notes ?? ""}
                              onChange={(e) => setMarks((m) => ({ ...m, [s.id]: { ...m[s.id], notes: e.target.value } }))}
                              placeholder="Optional"
                              className="w-full min-w-40 border border-[#c9b99f] p-2"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex justify-end">
                  <button className={btnPrimary} disabled={saving} onClick={save}>{saving ? "Saving…" : "Save attendance"}</button>
                </div>
              </>
            )}
          </section>

          <aside className="h-fit border border-[#b28a45]/40 bg-white p-5">
            <h2 className="serif text-xl text-[#571c2b]">Recent sessions</h2>
            {sessions.length === 0 ? (
              <p className="mt-3 text-sm text-[#62564d]">No attendance recorded for this class yet.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {sessions.map(([d, s]) => (
                  <li key={d}>
                    <button onClick={() => setDate(d)} className={`flex w-full justify-between px-2 py-1.5 text-left hover:bg-[#efe2d0] ${d === date ? "bg-[#efe2d0]" : ""}`}>
                      <span>{formatDate(d)}</span>
                      <span className="text-[#62564d]">{s.present}/{s.total} <StatusBadge status="Present" /></span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
