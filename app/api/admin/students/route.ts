import { NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/supabase-admin";

const clean = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

/** Create a student login (auth user) and their profile. */
export async function POST(req: Request) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { db } = auth;

  const body = await req.json().catch(() => ({}));
  const full_name = clean(body.full_name, 100);
  const email = clean(body.email, 150).toLowerCase();
  const phone = clean(body.phone, 30) || null;
  const programme = clean(body.programme, 100);
  const joined_on = clean(body.joined_on, 10) || null;
  const password = String(body.password ?? "");

  if (!full_name || !email || !programme) {
    return NextResponse.json({ error: "Name, email and programme are required." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }

  const { data: created, error: createError } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name, role: "student" },
  });
  if (createError || !created.user) {
    return NextResponse.json(
      { error: createError?.message ?? "Could not create the login." },
      { status: 400 }
    );
  }

  const { data: profile, error: profileError } = await db
    .from("student_profiles")
    .insert({ id: created.user.id, full_name, email, phone, programme, joined_on })
    .select()
    .single();
  if (profileError) {
    // Roll back the login so the admin can retry cleanly.
    await db.auth.admin.deleteUser(created.user.id);
    return NextResponse.json({ error: profileError.message }, { status: 400 });
  }

  return NextResponse.json({ profile });
}

/** Reset a student's password, or change their login email. */
export async function PATCH(req: Request) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { db } = auth;

  const body = await req.json().catch(() => ({}));
  const id = clean(body.id, 64);
  if (!id) return NextResponse.json({ error: "Missing student id." }, { status: 400 });

  const changes: { password?: string; email?: string; email_confirm?: boolean } = {};
  if (body.password !== undefined) {
    const password = String(body.password);
    if (password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
    }
    changes.password = password;
  }
  if (body.email !== undefined) {
    const email = clean(body.email, 150).toLowerCase();
    if (!email) return NextResponse.json({ error: "Email cannot be empty." }, { status: 400 });
    changes.email = email;
    changes.email_confirm = true;
  }
  if (!Object.keys(changes).length) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  const { error } = await db.auth.admin.updateUserById(id, changes);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

/** Delete a student's login; their profile, enrolments and attendance cascade. */
export async function DELETE(req: Request) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { db, userId } = auth;

  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!id) return NextResponse.json({ error: "Missing student id." }, { status: 400 });
  if (id === userId) {
    return NextResponse.json({ error: "You cannot delete your own account." }, { status: 400 });
  }
  const { data: isAdmin } = await db.from("admin_users").select("user_id").eq("user_id", id).maybeSingle();
  if (isAdmin) {
    return NextResponse.json({ error: "This account is an administrator and cannot be deleted here." }, { status: 400 });
  }

  const { error } = await db.auth.admin.deleteUser(id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
