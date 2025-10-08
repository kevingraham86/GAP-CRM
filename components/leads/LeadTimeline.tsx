import { Card, CardHeader } from "../ui/card";

interface TimelineEntry {
  id: string;
  entry_type: "note" | "activity";
  created_at: string;
  actor?: string;
  body_md?: string;
  kind?: string;
}

export function LeadTimeline({ entries }: { entries: TimelineEntry[] }) {
  return (
    <Card>
      <CardHeader title="Timeline" />
      <div className="space-y-4">
        {entries.map((entry) => (
          <div key={entry.id} className="border-l-2 border-slate-200 pl-4">
            <div className="text-xs uppercase tracking-wide text-slate-400">
              {entry.entry_type.toUpperCase()} • {new Date(entry.created_at).toLocaleString()}
            </div>
            <div className="text-sm font-semibold text-slate-700">{entry.actor ?? entry.kind}</div>
            <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{entry.body_md ?? ""}</p>
          </div>
        ))}
        {entries.length === 0 && (
          <p className="text-sm text-slate-500">No timeline entries yet.</p>
        )}
      </div>
    </Card>
  );
}
