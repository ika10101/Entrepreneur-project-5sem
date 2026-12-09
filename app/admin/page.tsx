"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { Empty, Notice, PageHeader, StatCard, StatusBadge, formatDate, today } from "../../components/admin/ui";

type RecentEnquiry = { id: number; name: string; programme: string; status: string; created_at: string };

export default function AdminDashboard() {
  const [stats, setStats] = useState({ newEnquiries: 0, totalEnquiries: 0, students: 0, classes: 0, todayMarked: 0, published: 0 });
  const [recent, setRecent] = useState<RecentEnquiry[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const db = supabase;
    if (!db) return;
    const count = (table: string) => db.from(table).select("*", { count: "exact", head: true });
    (async () => {
      const results = await Promise.all([
        count("enquiries").eq("status", "New"),
        count("enquiries"),
        count("student_profiles").eq("active", true),
        count("student_classes").eq("active", true),
        count("student_attendance").eq("class_date", today()),
        count("student_announcements").eq("published", true),
      ]);
      const failed = results.find((r) => r.error);
      if (failed) setError(failed.error!.message);
      const [n, t, s, c, a, p] = results.map((r) => r.count ?? 0);
      setStats({ newEnquiries: n, totalEnquiries: t, students: s, classes: c, todayMarked: a, published: p });

      const { data } = await db
        .from("enquiries")
        .select("id,name,programme,status,created_at")
        .order("created_at", { ascending: false })
        .limit(6);
      setRecent((data ?? []) as RecentEnquiry[]);
      setLoading(false);
    })();
  }, []);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="An overview of the academy at a glance." />
      <Notice kind="error">{error}</Notice>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="New enquiries" value={loading ? "…" : stats.newEnquiries} hint={`${stats.totalEnquiries} in total`} />
        <StatCard label="Active students" value={loading ? "…" : stats.students} />
        <StatCard label="Active classes" value={loading ? "…" : stats.classes} />
        <StatCard label="Attendance marked today" value={loading ? "…" : stats.todayMarked} hint="student records" />
        <StatCard label="Published announcements" value={loading ? "…" : stats.published} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="border border-[#b28a45]/40 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="serif text-2xl text-[#571c2b]">Latest enquiries</h2>
            <Link href="/admin/enquiries" className="text-sm text-[#571c2b] hover:underline">
              View all →
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="mt-4 text-sm text-[#62564d]">{loading ? "Loading…" : "No enquiries yet."}</p>
          ) : (
            <ul className="mt-4 divide-y divide-[#efe2d0]">
              {recent.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#571c2b]">{e.name}</p>
                    <p className="text-xs text-[#62564d]">
                      {e.programme} · {formatDate(e.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={e.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border border-[#b28a45]/40 bg-white p-6">
          <h2 className="serif text-2xl text-[#571c2b]">Quick actions</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              ["Mark today's attendance", "/admin/attendance"],
              ["Add a student", "/admin/students?new=1"],
              ["Create a class", "/admin/classes?new=1"],
              ["Post an announcement", "/admin/announcements?new=1"],
            ].map(([label, href]) => (
              <Link key={href} href={href} className="border border-[#c9b99f] p-4 text-sm text-[#571c2b] transition hover:bg-[#efe2d0]">
                {label}
              </Link>
            ))}
          </div>
          {!loading && stats.classes === 0 && (
            <div className="mt-5">
              <Empty>Start by creating classes, then add students and enrol them.</Empty>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
