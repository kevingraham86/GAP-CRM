import { requireUser } from "../../../../lib/auth/session";
import { listTeams, listUsers } from "../../../../lib/services/users";
import { Card, CardHeader } from "../../../../components/ui/card";
import { Table, TBody, THead, TH, TD } from "../../../../components/ui/table";

export default async function UsersAdminPage() {
  const user = await requireUser();
  const [users, teams] = await Promise.all([listUsers(user), listTeams(user)]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Users & Teams</h1>
        <p className="text-sm text-slate-600">
          Provision teammates, audit roles, and inspect team assignments.
        </p>
      </div>
      <Card>
        <CardHeader title="Users" />
        <Table>
          <THead>
            <tr>
              <TH>Name</TH>
              <TH>Email</TH>
              <TH>Role</TH>
              <TH>Status</TH>
              <TH>Last login</TH>
            </tr>
          </THead>
          <TBody>
            {users.map((row: any) => (
              <tr key={row.id}>
                <TD>{row.name}</TD>
                <TD>{row.email}</TD>
                <TD className="uppercase">{row.role}</TD>
                <TD>{row.status}</TD>
                <TD>{row.last_login_at ? new Date(row.last_login_at).toLocaleString() : "-"}</TD>
              </tr>
            ))}
          </TBody>
        </Table>
      </Card>
      <Card>
        <CardHeader title="Teams" />
        <div className="space-y-4">
          {teams.map((team: any) => (
            <div key={team.id} className="rounded-md border border-slate-200 p-4">
              <div className="font-semibold text-slate-800">{team.name}</div>
              <ul className="mt-2 space-y-1 text-sm text-slate-600">
                {(team.members ?? []).map((member: any, index: number) => (
                  <li key={index}>
                    {member.user_id?.slice(0, 6)} • {member.role}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
