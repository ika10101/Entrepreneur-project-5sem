import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client using the service role key.
 * Never import this from a client component.
 */
export function getServiceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Checks the request's bearer token belongs to a user listed in admin_users.
 * Returns the service client when the caller is an admin, otherwise an error.
 */
export async function requireAdmin(
  req: Request
): Promise<{ db: SupabaseClient; userId: string } | { error: string; status: number }> {
  const db = getServiceClient();
  if (!db) {
    return {
      error:
        "SUPABASE_SERVICE_ROLE_KEY is not set on the server, so student logins cannot be managed yet.",
      status: 503,
    };
  }
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return { error: "Not signed in.", status: 401 };

  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return { error: "Your session has expired. Sign in again.", status: 401 };

  const { data: admin } = await db
    .from("admin_users")
    .select("user_id")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (!admin) return { error: "This account is not an administrator.", status: 403 };

  return { db, userId: data.user.id };
}
