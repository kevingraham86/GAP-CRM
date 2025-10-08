"use client";

import { useState } from "react";

interface LeadActionsProps {
  leadId: string;
}

export function LeadActions({ leadId }: LeadActionsProps) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const trigger = async (path: string, body?: Record<string, unknown>) => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body ?? {})
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || "Unexpected error");
      }
      setMessage("Success");
    } catch (error: any) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-slate-700">Quick actions</h3>
      <button
        className="w-full rounded-md bg-brand px-3 py-2 text-sm font-medium text-brand-foreground shadow disabled:opacity-60"
        disabled={loading}
        onClick={() => trigger(`/api/leads/${leadId}/claim`)}
      >
        Claim lead
      </button>
      <button
        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-medium disabled:opacity-60"
        disabled={loading}
        onClick={() => {
          const assignee = window.prompt("Assign to user id?");
          if (!assignee) return;
          trigger(`/api/leads/${leadId}/assign`, { toUserId: assignee, reason: "Reassign from detail" });
        }}
      >
        Reassign
      </button>
      <button
        className="w-full rounded-md border border-amber-400 px-3 py-2 text-sm font-medium text-amber-600 disabled:opacity-60"
        disabled={loading}
        onClick={() => trigger(`/api/leads/${leadId}/recycle`, { reason: "Recycle from UI" })}
      >
        Recycle
      </button>
      <button
        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-medium disabled:opacity-60"
        disabled={loading}
        onClick={() => {
          const sequence = window.prompt("Sequence ID to enroll?");
          if (!sequence) return;
          trigger(`/api/leads/${leadId}/enroll`, { sequence_id: sequence });
        }}
      >
        Enroll in sequence
      </button>
      {message && <p className="text-xs text-slate-500">{message}</p>}
    </aside>
  );
}
