import { notFound } from "next/navigation";
import { requireUser } from "../../../../lib/auth/session";
import { getLeadDetail, getTimeline } from "../../../../lib/services/leads";
import { LeadSummary } from "../../../../components/leads/LeadSummary";
import { LeadTimeline } from "../../../../components/leads/LeadTimeline";
import { LeadActions } from "../../../../components/leads/LeadActions";
import { Card, CardHeader } from "../../../../components/ui/card";

interface LeadDetailPageProps {
  params: { id: string };
}

export default async function LeadDetailPage({ params }: LeadDetailPageProps) {
  const user = await requireUser();
  const lead = await getLeadDetail(params.id, user);
  if (!lead) {
    notFound();
  }
  const timeline = await getTimeline(params.id, user);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
      <div className="space-y-6">
        <LeadSummary lead={lead} />
        <Card>
          <CardHeader title="Details" />
          <pre className="whitespace-pre-wrap text-sm text-slate-600">
            {JSON.stringify(lead, null, 2)}
          </pre>
        </Card>
        <LeadTimeline entries={timeline} />
        <Card>
          <CardHeader title="Audit" />
          <p className="text-sm text-slate-600">
            Audit entries load from the audit_log view defined in the database migrations.
          </p>
        </Card>
      </div>
      <div className="space-y-6">
        <LeadActions leadId={params.id} />
        <Card>
          <CardHeader title="Files" />
          <p className="text-sm text-slate-600">File management integrates with Supabase storage.</p>
        </Card>
      </div>
    </div>
  );
}
