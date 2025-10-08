import { LeadTable } from "../../../components/leads/LeadTable";
import { LeadTabs } from "../../../components/leads/LeadTabs";
import { requireUser } from "../../../lib/auth/session";
import { listLeads } from "../../../lib/services/leads";

const STAGES = ["new", "working", "nurture", "won", "lost", "recycle", "disqualified"];

interface LeadsPageProps {
  searchParams: Record<string, string | string[] | undefined>;
}

export default async function LeadsPage({ searchParams }: LeadsPageProps) {
  const user = await requireUser();
  const normalized = Object.fromEntries(
    Object.entries(searchParams)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => [key, Array.isArray(value) ? value[0] : value as string])
  );
  const leads = await listLeads(normalized, user);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Leads</h1>
        <p className="text-sm text-slate-600">
          Monitor queues, inline edit stages, and coordinate with teammates.
        </p>
      </div>
      <LeadTabs />
      <LeadTable leads={leads} stages={STAGES} />
    </div>
  );
}
