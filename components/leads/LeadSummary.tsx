import { Card, CardHeader, CardSection } from "../ui/card";

interface LeadDetailProps {
  lead: Record<string, any>;
}

export function LeadSummary({ lead }: LeadDetailProps) {
  return (
    <Card className="space-y-4">
      <CardHeader title="Lead Overview" />
      <CardSection title="Account">
        <div>Name: {lead.account_name ?? lead.company_name ?? lead.id}</div>
        <div>Territory: {lead.territory ?? "-"}</div>
        <div>Owner: {lead.owner_name ?? "Unassigned"}</div>
      </CardSection>
      <CardSection title="Contact">
        <div>Contact: {lead.contact_name ?? 'Unspecified'}</div>
        <div>Email: {lead.email_masked ?? lead.email ?? 'Hidden'}</div>
        <div>Phone: {lead.phone_masked ?? lead.phone ?? 'Hidden'}</div>
        <div>Title: {lead.title ?? "-"}</div>
      </CardSection>
      <CardSection title="Status">
        <div>Stage: {lead.stage}</div>
        <div>Score: {lead.score ?? "-"}</div>
        <div>Queue: {lead.queue}</div>
      </CardSection>
    </Card>
  );
}
