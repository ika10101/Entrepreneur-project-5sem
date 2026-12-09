"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../../../lib/supabase";
import {
  Empty, Field, Modal, Notice, PROGRAMMES, PageHeader, StatusBadge, adminFetch, btnLink,
  btnPrimary, btnSecondary, downloadCsv, formatDate, inputClass, today,
} from "../../../components/admin/ui";

type Student = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  programme: string;
  joined_on: string | null;
  active: boolean;
  created_at: string;
};
type ClassRow = { id: string; title: string; programme: string; schedule: string | null; active: boolean };
type Enrolment = { student_id: string; class_id: string };

type Dialog =
  | { kind: "create"; prefill: Partial<Student> & { enquiry?: string } }
  | { kind: "edit"; student: Student }
  | { kind: "password"; student: Student }
  | { kind: "classes"; student: Student }
  | null;

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [enrolments, setEnrolments] = useState<Enrolment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [show, setShow] = useState<"active" | "inactive" | "all">("active");
  const [dialog, setDialog] = useState<Dialog>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const [s, c, e] = await Promise.all([
      supabase.from("student_profiles").select("*").order("full_name"),
      supabase.from("student_classes").select("id,title,programme,schedule,active").order("title"),
      supabase.from("student_class_enrollments").select("student_id,class_id"),
    ]);
    const err = s.error || c.error || e.error;
    if (err) setError(err.message);
    setStudents((s.data ?? []) as Student[]);
    setClasses((c.data ?? []) as ClassRow[]);
    setEnrolments((e.data ?? []) as Enrolment[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    // Open the "add student" form when arriving from the dashboard or an enquiry.
    void load().then(() => {
      const p = new URLSearchParams(window.location.search);
      if (p.get("new")) {
        setDialog({
          kind: "create",
          prefill: {
            full_name: p.get("name") ?? "",
            email: p.get("email") ?? "",
            phone: p.get("phone") ?? "",
            programme: PROGRAMMES.includes(p.get("programme") ?? "") ? p.get("programme")! : PROGRAMMES[0],
            enquiry: p.get("enquiry") ?? undefined,
          },
        });
        window.history.replaceState(null, "", "/admin/students");
      }
    });
  }, [load]);

  const classTitles = useMemo(() => Object.fromEntries(classes.map((c) => [c.id, c.title])), [classes]);
  const classesOf = (id: string) => enrolments.filter((e) => e.student_id === id).map((e) => classTitles[e.class_id]).filter(Boolean);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter(
      (s) =>
        (show === "all" || (show === "active" ? s.active : !s.active)) &&
        (!q || [s.full_name, s.email, s.phone, s.programme].some((v) => v?.toLowerCase().includes(q)))
    );
  }, [students, search, show]);

  async function remove(s: Student) {
    if (!confirm(`Delete ${s.full_name}? Their login, enrolments and attendance history will be removed permanently.\n\nTip: mark them inactive instead to keep their records.`)) return;
    try {
      await adminFetch(`/api/admin/students?id=${encodeURIComponent(s.id)}`, { method: "DELETE" });
      setSuccess(`${s.full_name} was deleted.`);
      void load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const done = (msg: string) => {
    setDialog(null);
    setSuccess(msg);
    setError("");
    void load();
  };

  return (
    <>
      <PageHeader
        title="Students"
        subtitle="Student logins for the Student Portal, their details and class enrolments."
        actions={
          <>
            <button
              className={btnSecondary}
              disabled={!filtered.length}
              onClick={() =>
                downloadCsv(
                  `students-${today()}.csv`,
                  filtered.map((s) => ({
                    name: s.full_name, email: s.email, phone: s.phone, programme: s.programme,
                    joined_on: s.joined_on, active: s.active, classes: classesOf(s.id).join("; "),
                  }))
                )
              }
            >
              Export CSV
            </button>
            <button className={btnPrimary} onClick={() => setDialog({ kind: "create", prefill: { programme: PROGRAMMES[0] } })}>
              + Add student
            </button>
          </>
        }
      />
      <Notice kind="error" onClose={() => setError("")}>{error}</Notice>
      <Notice kind="success" onClose={() => setSuccess("")}>{success}</Notice>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <input
          type="search"
          placeholder="Search students…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${inputClass} mt-0 max-w-xs`}
        />
        <select value={show} onChange={(e) => setShow(e.target.value as typeof show)} className="border border-[#c9b99f] bg-white p-2.5 text-sm">
          <option value="active">Active students</option>
          <option value="inactive">Inactive students</option>
          <option value="all">All students</option>
        </select>
      </div>

      {loading ? (
        <p>Loading…</p>
      ) : filtered.length === 0 ? (
        <Empty>{students.length ? "No students match your filters." : "No students yet. Click “Add student” to create the first login."}</Empty>
      ) : (
        <div className="overflow-x-auto border border-[#b28a45]/40 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#571c2b] text-white">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Contact</th>
                <th className="p-3">Programme</th>
                <th className="p-3">Classes</th>
                <th className="p-3">Joined</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const cls = classesOf(s.id);
                return (
                  <tr key={s.id} className="border-b border-[#efe2d0] align-top">
                    <td className="p-3">
                      <p className="font-medium text-[#571c2b]">{s.full_name}</p>
                      {!s.active && <StatusBadge status="Inactive" />}
                    </td>
                    <td className="p-3">
                      <p>{s.email}</p>
                      <p className="text-[#62564d]">{s.phone || "—"}</p>
                    </td>
                    <td className="p-3">{s.programme}</td>
                    <td className="p-3">
                      {cls.length ? cls.join(", ") : <span className="text-[#8a715d]">None</span>}
                      <button className={`${btnLink} ml-2`} onClick={() => setDialog({ kind: "classes", student: s })}>
                        Manage
                      </button>
                    </td>
                    <td className="p-3 whitespace-nowrap">{formatDate(s.joined_on)}</td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-x-3 gap-y-1">
                        <button className={btnLink} onClick={() => setDialog({ kind: "edit", student: s })}>Edit</button>
                        <button className={btnLink} onClick={() => setDialog({ kind: "password", student: s })}>Reset password</button>
                        <button className="text-sm text-red-700 hover:underline" onClick={() => remove(s)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {dialog?.kind === "create" && (
        <StudentForm prefill={dialog.prefill} classes={classes} onClose={() => setDialog(null)} onDone={done} />
      )}
      {dialog?.kind === "edit" && (
        <StudentForm student={dialog.student} classes={classes} onClose={() => setDialog(null)} onDone={done} />
      )}
      {dialog?.kind === "password" && (
        <PasswordForm student={dialog.student} onClose={() => setDialog(null)} onDone={done} />
      )}
      {dialog?.kind === "classes" && (
        <EnrolmentForm
          student={dialog.student}
          classes={classes}
          enrolled={enrolments.filter((e) => e.student_id === dialog.student.id).map((e) => e.class_id)}
          onClose={() => setDialog(null)}
          onDone={done}
        />
      )}
    </>
  );
}

function StudentForm({
  student, prefill, classes, onClose, onDone,
}: {
  student?: Student;
  prefill?: Partial<Student> & { enquiry?: string };
  classes: ClassRow[];
  onClose: () => void;
  onDone: (msg: string) => void;
}) {
  const editing = !!student;
  const initial = student ?? prefill ?? {};
  const [form, setForm] = useState({
    full_name: initial.full_name ?? "",
    email: initial.email ?? "",
    phone: initial.phone ?? "",
    programme: initial.programme ?? PROGRAMMES[0],
    joined_on: initial.joined_on ?? today(),
    active: student?.active ?? true,
    password: "",
  });
  const [classIds, setClassIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof form, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));
  const programmeOptions = Array.from(new Set([...PROGRAMMES, form.programme]));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    try {
      if (editing) {
        const email = form.email.trim().toLowerCase();
        if (email !== student!.email) {
          await adminFetch("/api/admin/students", { method: "PATCH", body: JSON.stringify({ id: student!.id, email }) });
        }
        const { error } = await supabase
          .from("student_profiles")
          .update({
            full_name: form.full_name.trim(),
            email,
            phone: form.phone.trim() || null,
            programme: form.programme,
            joined_on: form.joined_on || null,
            active: form.active,
          })
          .eq("id", student!.id);
        if (error) throw error;
        onDone(`${form.full_name} was updated.`);
      } else {
        const { profile } = await adminFetch("/api/admin/students", { method: "POST", body: JSON.stringify(form) });
        if (classIds.length) {
          const { error } = await supabase
            .from("student_class_enrollments")
            .insert(classIds.map((class_id) => ({ student_id: profile.id, class_id })));
          if (error) throw error;
        }
        if (prefill?.enquiry) {
          await supabase.from("enquiries").update({ status: "Admitted" }).eq("id", Number(prefill.enquiry));
        }
        onDone(`${form.full_name} can now sign in to the Student Portal with ${form.email} and the password you set.`);
      }
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal title={editing ? "Edit student" : "Add student"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <Notice kind="error">{error}</Notice>}
        <Field label="Full name *">
          <input required maxLength={100} value={form.full_name} onChange={(e) => set("full_name", e.target.value)} className={inputClass} />
        </Field>
        <Field label="Email (used to sign in) *">
          <input required type="email" maxLength={150} value={form.email} onChange={(e) => set("email", e.target.value)} className={inputClass} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone">
            <input maxLength={30} value={form.phone ?? ""} onChange={(e) => set("phone", e.target.value)} className={inputClass} />
          </Field>
          <Field label="Joined on">
            <input type="date" value={form.joined_on ?? ""} onChange={(e) => set("joined_on", e.target.value)} className={inputClass} />
          </Field>
        </div>
        <Field label="Programme *">
          <select value={form.programme} onChange={(e) => set("programme", e.target.value)} className={inputClass}>
            {programmeOptions.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </Field>
        {editing ? (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} />
            Active student
          </label>
        ) : (
          <>
            <Field label="Initial password * (at least 8 characters — share it with the student)">
              <input required minLength={8} type="text" autoComplete="off" value={form.password} onChange={(e) => set("password", e.target.value)} className={inputClass} />
            </Field>
            {classes.some((c) => c.active) && (
              <fieldset>
                <legend className="text-sm text-[#3d332e]">Enrol in classes</legend>
                <div className="mt-2 max-h-40 space-y-1 overflow-y-auto border border-[#c9b99f] bg-white p-3">
                  {classes.filter((c) => c.active).map((c) => (
                    <label key={c.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={classIds.includes(c.id)}
                        onChange={(e) => setClassIds((ids) => (e.target.checked ? [...ids, c.id] : ids.filter((i) => i !== c.id)))}
                      />
                      {c.title} <span className="text-[#8a715d]">· {c.programme}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={btnSecondary} onClick={onClose}>Cancel</button>
          <button disabled={busy} className={btnPrimary}>{busy ? "Saving…" : editing ? "Save changes" : "Create student"}</button>
        </div>
      </form>
    </Modal>
  );
}

function PasswordForm({ student, onClose, onDone }: { student: Student; onClose: () => void; onDone: (msg: string) => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await adminFetch("/api/admin/students", { method: "PATCH", body: JSON.stringify({ id: student.id, password }) });
      onDone(`Password for ${student.full_name} was changed.`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return (
    <Modal title="Reset password" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <Notice kind="error">{error}</Notice>}
        <p className="text-sm text-[#62564d]">Set a new password for <strong>{student.full_name}</strong> ({student.email}).</p>
        <Field label="New password (at least 8 characters)">
          <input required minLength={8} type="text" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        </Field>
        <div className="flex justify-end gap-2">
          <button type="button" className={btnSecondary} onClick={onClose}>Cancel</button>
          <button disabled={busy} className={btnPrimary}>{busy ? "Saving…" : "Set password"}</button>
        </div>
      </form>
    </Modal>
  );
}

function EnrolmentForm({
  student, classes, enrolled, onClose, onDone,
}: {
  student: Student;
  classes: ClassRow[];
  enrolled: string[];
  onClose: () => void;
  onDone: (msg: string) => void;
}) {
  const [selected, setSelected] = useState<string[]>(enrolled);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save() {
    if (!supabase) return;
    setBusy(true);
    const add = selected.filter((id) => !enrolled.includes(id));
    const drop = enrolled.filter((id) => !selected.includes(id));
    const results = await Promise.all([
      add.length ? supabase.from("student_class_enrollments").insert(add.map((class_id) => ({ student_id: student.id, class_id }))) : null,
      drop.length ? supabase.from("student_class_enrollments").delete().eq("student_id", student.id).in("class_id", drop) : null,
    ]);
    const err = results.find((r) => r?.error)?.error;
    if (err) {
      setError(err.message);
      setBusy(false);
    } else onDone(`Classes updated for ${student.full_name}.`);
  }
  const visible = classes.filter((c) => c.active || enrolled.includes(c.id));
  return (
    <Modal title={`Classes · ${student.full_name}`} onClose={onClose}>
      {error && <Notice kind="error">{error}</Notice>}
      {visible.length === 0 ? (
        <Empty>No classes exist yet. Create them on the Classes page first.</Empty>
      ) : (
        <div className="space-y-2">
          {visible.map((c) => (
            <label key={c.id} className="flex items-start gap-3 border border-[#efe2d0] bg-white p-3 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={selected.includes(c.id)}
                onChange={(e) => setSelected((s) => (e.target.checked ? [...s, c.id] : s.filter((i) => i !== c.id)))}
              />
              <span>
                <span className="font-medium text-[#571c2b]">{c.title}</span>
                {!c.active && <span className="ml-2"><StatusBadge status="Inactive" /></span>}
                <span className="block text-[#62564d]">{c.programme}{c.schedule ? ` · ${c.schedule}` : ""}</span>
              </span>
            </label>
          ))}
        </div>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <button className={btnSecondary} onClick={onClose}>Cancel</button>
        <button disabled={busy || !visible.length} className={btnPrimary} onClick={save}>{busy ? "Saving…" : "Save"}</button>
      </div>
    </Modal>
  );
}
