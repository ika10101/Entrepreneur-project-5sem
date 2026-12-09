
"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../../lib/supabase";

type StudentProfile = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  programme: string;
  joined_on: string | null;
};

type StudentClass = {
  id: string;
  title: string;
  programme: string;
  instructor: string | null;
  schedule: string | null;
  location: string | null;
};

type Attendance = {
  id: string;
  class_date: string;
  status: string;
  notes: string | null;
  class_id: string;
};

type Announcement = {
  id: string;
  title: string;
  body: string;
  created_at: string;
};

const formatDate = (date: string) =>
  new Date(date + (date.length === 10 ? "T00:00:00" : ""))
    .toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

export default function StudentPortal() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [classes, setClasses] = useState<StudentClass[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [activeTab, setActiveTab] = useState("Overview");

  useEffect(() => {
    if (!supabase) {
      setError("Student portal is not configured. Please contact the academy.");
      setAuthReady(true);
      return;
    }

    const db = supabase;

    db.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setError("");
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session || !supabase) return;

    let cancelled = false;

    async function loadStudentData() {
      if (!supabase) return;

      setLoadingData(true);
      setError("");

      const userId = session!.user.id;

      const { data: student, error: profileError } = await supabase
        .from("student_profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      if (cancelled) return;

      if (profileError || !student) {
        setError(
          "Your student profile has not been added yet. Please contact the academy."
        );
        setLoadingData(false);
        return;
      }

      setProfile(student as StudentProfile);

      const [
        { data: enrolments, error: enrolmentError },
        { data: attendanceRows, error: attendanceError },
        { data: announcementRows, error: announcementError },
      ] = await Promise.all([
        supabase
          .from("student_class_enrollments")
          .select("class_id")
          .eq("student_id", userId),

        supabase
          .from("student_attendance")
          .select("*")
          .eq("student_id", userId)
          .order("class_date", { ascending: false }),

        supabase
          .from("student_announcements")
          .select("*")
          .eq("published", true)
          .order("created_at", { ascending: false }),
      ]);

      if (cancelled) return;

      if (enrolmentError || attendanceError || announcementError) {
        setError("Some portal information could not be loaded. Please refresh.");
      }

      const classIds = (enrolments ?? []).map(
        (item: { class_id: string }) => item.class_id
      );

      if (classIds.length > 0) {
        const { data: classRows } = await supabase
          .from("student_classes")
          .select("*")
          .in("id", classIds)
          .eq("active", true);

        if (!cancelled) setClasses((classRows ?? []) as StudentClass[]);
      } else {
        setClasses([]);
      }

      if (!cancelled) {
        setAttendance((attendanceRows ?? []) as Attendance[]);
        setAnnouncements((announcementRows ?? []) as Announcement[]);
        setLoadingData(false);
      }
    }

    loadStudentData();

    return () => {
      cancelled = true;
    };
  }, [session]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();

    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }

    setBusy(true);
    setError("");

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setBusy(false);

    if (loginError) {
      setError("Login failed. Please check your email and password.");
    }
  }

  async function handleLogout() {
    if (!supabase) return;

    const { error: logoutError } = await supabase.auth.signOut();

    if (logoutError) {
      setError("Unable to sign out. Please try again.");
      return;
    }

    setProfile(null);
    setClasses([]);
    setAttendance([]);
    setAnnouncements([]);
    setPassword("");
    setActiveTab("Overview");
  }

  const presentCount = attendance.filter(
    (item) => item.status === "Present"
  ).length;

  const attendanceRate =
    attendance.length > 0
      ? Math.round((presentCount / attendance.length) * 100)
      : 0;

  if (!authReady) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#F4EBDD]">
        <p className="text-[#571C2B]">Loading student portal...</p>
      </main>
    );
  }

  // LOGIN SCREEN
  if (!session) {
    return (
      <main className="flex min-h-[78vh] items-center justify-center bg-[#F4EBDD] px-5 py-12">
        <div className="w-full max-w-md border border-[#B28A45]/40 bg-white p-8 shadow-xl">
          <div className="mb-7 text-center">
            <p className="text-xs tracking-[0.3em] text-[#B28A45]">
              NRITHYA DHAMA
            </p>
            <h1 className="mt-3 font-serif text-4xl text-[#571C2B]">
              Student Portal
            </h1>
            <p className="mt-3 text-sm text-gray-600">
              Your learning journey, all in one place.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="text-sm text-gray-700">
                Student Email
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your registered email"
                className="mt-2 w-full border border-[#D5C5AE] bg-[#FFFCF7] p-3 outline-none focus:border-[#B28A45]"
              />
            </div>

            <div>
              <label className="text-sm text-gray-700">
                Password
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="mt-2 w-full border border-[#D5C5AE] bg-[#FFFCF7] p-3 outline-none focus:border-[#B28A45]"
              />
            </div>

            <button
              disabled={busy}
              className="w-full bg-[#571C2B] p-4 text-sm tracking-[0.2em] text-white transition hover:bg-[#713447] disabled:opacity-60"
            >
              {busy ? "SIGNING IN..." : "SIGN IN"}
            </button>

            {error && (
              <p role="alert" className="text-center text-sm text-red-700">
                {error}
              </p>
            )}
          </form>

          <p className="mt-7 text-center text-xs text-gray-500">
            Need help accessing your account? Contact the academy.
          </p>
        </div>
      </main>
    );
  }

  // DASHBOARD
  return (
    <main className="min-h-screen bg-[#F4EBDD]">
      <section className="bg-[#571C2B] px-5 py-10 text-white md:px-10">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.3em] text-[#D6B46A]">
              NRITHYA DHAMA · STUDENT SPACE
            </p>
            <h1 className="mt-3 font-serif text-3xl md:text-5xl">
              Namaste{profile ? `, ${profile.full_name}` : ""}!
            </h1>
            <p className="mt-2 text-sm text-[#E8D8D0]">
              Welcome to your learning space.
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="border border-[#D6B46A] px-4 py-2 text-sm text-[#F4EBDD] hover:bg-[#713447]"
          >
            Sign out
          </button>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-8 md:px-10">
        <nav className="mb-8 flex flex-wrap gap-2">
          {["Overview", "My Profile", "My Classes", "Attendance", "Announcements"].map(
            (tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-3 text-sm transition ${
                  activeTab === tab
                    ? "bg-[#571C2B] text-white"
                    : "border border-[#C9B99F] bg-white text-[#571C2B] hover:bg-[#EFE2D0]"
                }`}
              >
                {tab}
              </button>
            )
          )}
        </nav>

        {error && (
          <div role="alert" className="mb-6 border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error}
          </div>
        )}

        {loadingData ? (
          <p className="py-16 text-center text-[#571C2B]">
            Loading your information...
          </p>
        ) : (
          <>
            {activeTab === "Overview" && (
              <div className="space-y-7">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    {
                      label: "My Programme",
                      value: profile?.programme ?? "—",
                    },
                    {
                      label: "Enrolled Classes",
                      value: String(classes.length),
                    },
                    {
                      label: "Attendance",
                      value: `${attendanceRate}%`,
                    },
                    {
                      label: "Announcements",
                      value: String(announcements.length),
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="border border-[#DCCDB8] bg-white p-6"
                    >
                      <p className="text-xs uppercase tracking-widest text-[#997747]">
                        {item.label}
                      </p>
                      <p className="mt-3 font-serif text-2xl text-[#571C2B]">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="bg-white p-6">
                    <h2 className="font-serif text-2xl text-[#571C2B]">
                      My Classes
                    </h2>
                    {classes.length === 0 ? (
                      <p className="mt-4 text-sm text-gray-500">
                        No classes have been assigned yet.
                      </p>
                    ) : (
                      classes.map((item) => (
                        <div key={item.id} className="mt-4 border-t pt-4">
                          <p className="font-medium text-[#571C2B]">
                            {item.title}
                          </p>
                          <p className="mt-1 text-sm text-gray-600">
                            {item.schedule || "Schedule to be announced"}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="bg-white p-6">
                    <h2 className="font-serif text-2xl text-[#571C2B]">
                      Latest Announcements
                    </h2>
                    {announcements.length === 0 ? (
                      <p className="mt-4 text-sm text-gray-500">
                        No announcements yet.
                      </p>
                    ) : (
                      announcements.slice(0, 3).map((item) => (
                        <div key={item.id} className="mt-4 border-t pt-4">
                          <p className="font-medium text-[#571C2B]">
                            {item.title}
                          </p>
                          <p className="mt-1 text-sm text-gray-600">
                            {item.body}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "My Profile" && (
              <div className="max-w-2xl bg-white p-7">
                <h2 className="font-serif text-3xl text-[#571C2B]">
                  My Profile
                </h2>
                {profile && (
                  <div className="mt-6 space-y-5">
                    {[
                      ["Full Name", profile.full_name],
                      ["Email", profile.email],
                      ["Phone", profile.phone || "Not provided"],
                      ["Programme", profile.programme],
                      [
                        "Joined",
                        profile.joined_on
                          ? formatDate(profile.joined_on)
                          : "Not available",
                      ],
                    ].map(([label, value]) => (
                      <div key={label} className="border-b pb-4">
                        <p className="text-xs uppercase tracking-widest text-[#997747]">
                          {label}
                        </p>
                        <p className="mt-2 text-[#342B27]">{value}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "My Classes" && (
              <div className="space-y-4">
                <h2 className="font-serif text-3xl text-[#571C2B]">
                  My Classes
                </h2>
                {classes.length === 0 ? (
                  <div className="bg-white p-8 text-gray-500">
                    No classes assigned yet. Please contact the academy.
                  </div>
                ) : (
                  <div className="grid gap-5 md:grid-cols-2">
                    {classes.map((item) => (
                      <div key={item.id} className="border border-[#DCCDB8] bg-white p-6">
                        <p className="text-xs tracking-widest text-[#B28A45]">
                          {item.programme}
                        </p>
                        <h3 className="mt-2 font-serif text-2xl text-[#571C2B]">
                          {item.title}
                        </h3>
                        <p className="mt-4 text-sm text-gray-600">
                          Instructor: {item.instructor || "To be announced"}
                        </p>
                        <p className="mt-2 text-sm text-gray-600">
                          Schedule: {item.schedule || "To be announced"}
                        </p>
                        <p className="mt-2 text-sm text-gray-600">
                          Location: {item.location || "To be announced"}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "Attendance" && (
              <div>
                <h2 className="mb-5 font-serif text-3xl text-[#571C2B]">
                  Attendance Records
                </h2>
                <div className="overflow-x-auto bg-white">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#571C2B] text-white">
                      <tr>
                        <th className="p-4">Date</th>
                        <th className="p-4">Class</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendance.map((item) => (
                        <tr key={item.id} className="border-b">
                          <td className="p-4">{formatDate(item.class_date)}</td>
                          <td className="p-4">
                            {classes.find((c) => c.id === item.class_id)?.title || "Class"}
                          </td>
                          <td className="p-4">
                            <span className="font-medium text-[#571C2B]">
                              {item.status}
                            </span>
                          </td>
                          <td className="p-4 text-gray-600">
                            {item.notes || "—"}
                          </td>
                        </tr>
                      ))}
                      {attendance.length === 0 && (
                        <tr>
                          <td colSpan={4} className="p-8 text-center text-gray-500">
                            No attendance records available yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === "Announcements" && (
              <div className="space-y-5">
                <h2 className="font-serif text-3xl text-[#571C2B]">
                  Academy Announcements
                </h2>
                {announcements.length === 0 ? (
                  <div className="bg-white p-8 text-gray-500">
                    There are no new announcements.
                  </div>
                ) : (
                  announcements.map((item) => (
                    <article
                      key={item.id}
                      className="border-l-4 border-[#B28A45] bg-white p-6"
                    >
                      <p className="text-xs text-[#997747]">
                        {formatDate(item.created_at)}
                      </p>
                      <h3 className="mt-2 font-serif text-2xl text-[#571C2B]">
                        {item.title}
                      </h3>
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-gray-700">
                        {item.body}
                      </p>
                    </article>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>

      <footer className="border-t border-[#DCCDB8] py-6 text-center text-xs text-gray-500">
        Nrithya Dhama · Temple of Fine Arts
      </footer>
    </main>
  );
}
