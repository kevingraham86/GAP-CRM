import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "../supabase/server";
import type { SessionUser } from "./rbac";
import { withUserId } from "../db/pool";

export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = createServerSupabaseClient();
  const {
    data: { session }
  } = await supabase.auth.getSession();

  if (!session?.user) {
    return null;
  }

  const client = await withUserId(session.user.id, "read_only");
  try {
    const { rows } = await client.query(
      `select id, role, coalesce(array_agg(team_id) filter (where team_id is not null), '{}') as team_ids
       from user_context
       where id = $1
       group by id, role`,
      [session.user.id]
    );

    if (!rows.length) {
      return {
        id: session.user.id,
        role: "read_only",
        teamIds: []
      } as SessionUser;
    }

    const row = rows[0];
    return {
      id: row.id,
      role: row.role,
      teamIds: row.team_ids
    };
  } finally {
    client.release();
  }
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/signin");
  }
  return user;
}

export function signOutCookie() {
  cookies().delete("sb:token");
}
