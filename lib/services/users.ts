import { withUserId } from "../db/pool";
import type { SessionUser } from "../auth/rbac";
import { assertCanAssign } from "../auth/rbac";

export async function listUsers(user: SessionUser) {
  const client = await withUserId(user.id, user.role);
  try {
    const { rows } = await client.query(
      `select id, email, name, role, status, last_login_at from users order by name`
    );
    return rows;
  } finally {
    client.release();
  }
}

export async function listTeams(user: SessionUser) {
  const client = await withUserId(user.id, user.role);
  try {
    const { rows } = await client.query(
      `select t.id, t.name, json_agg(json_build_object('user_id', m.user_id, 'role', m.role)) as members
       from teams t
       left join team_memberships m on m.team_id = t.id
       group by t.id
       order by t.name`
    );
    return rows;
  } finally {
    client.release();
  }
}

export async function assignUserToTeam(
  manager: SessionUser,
  teamId: string,
  userId: string,
  role: string
) {
  assertCanAssign(manager);
  const client = await withUserId(manager.id, manager.role);
  try {
    await client.query("select assign_user_to_team($1, $2, $3)", [teamId, userId, role]);
  } finally {
    client.release();
  }
}
