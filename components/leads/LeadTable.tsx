"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTransition, useState } from "react";
import { Table, THead, TBody, TH, TD } from "../ui/table";

interface LeadRow {
  id: string;
  name: string;
  stage: string;
  score: number | null;
  owner_id: string | null;
  queue: string;
  source: string | null;
  last_touch_at: string | null;
}

interface LeadTableProps {
  leads: LeadRow[];
  stages: string[];
}

export function LeadTable({ leads, stages }: LeadTableProps) {
  const router = useRouter();
  const params = useSearchParams();
  const [selectedStage, setStage] = useState(params.get("stage") ?? "");
  const [isPending, startTransition] = useTransition();

  const updateStageFilter = (value: string) => {
    setStage(value);
    const newParams = new URLSearchParams(params.toString());
    if (value) {
      newParams.set("stage", value);
    } else {
      newParams.delete("stage");
    }
    startTransition(() => router.push(`/leads?${newParams.toString()}`));
  };

  return (
    <div className="mt-6 space-y-4">
      <div className="flex items-center justify-between">
        <input
          className="w-64 rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm"
          placeholder="Search accounts or domains"
          defaultValue={params.get("search") ?? ""}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              const searchParams = new URLSearchParams(params.toString());
              const target = event.currentTarget as HTMLInputElement;
              if (target.value) {
                searchParams.set("search", target.value);
              } else {
                searchParams.delete("search");
              }
              router.push(`/leads?${searchParams.toString()}`);
            }
          }}
        />
        <select
          className="rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm"
          value={selectedStage}
          onChange={(event) => updateStageFilter(event.target.value)}
          disabled={isPending}
        >
          <option value="">All stages</option>
          {stages.map((stage) => (
            <option key={stage} value={stage}>
              {stage}
            </option>
          ))}
        </select>
      </div>
      <Table>
        <THead>
          <tr>
            <TH>Name</TH>
            <TH>Stage</TH>
            <TH>Score</TH>
            <TH>Owner</TH>
            <TH>Last touch</TH>
            <TH>Source</TH>
          </tr>
        </THead>
        <TBody>
          {leads.map((lead) => (
            <tr key={lead.id} className="hover:bg-slate-50">
              <TD>
                <Link href={`/leads/${lead.id}`} className="font-medium text-slate-900">
                  {lead.name}
                </Link>
              </TD>
              <TD>{lead.stage}</TD>
              <TD>{lead.score ?? "-"}</TD>
              <TD>{lead.owner_id ? lead.owner_id.slice(0, 6) : "Unassigned"}</TD>
              <TD>{lead.last_touch_at ? new Date(lead.last_touch_at).toLocaleString() : "-"}</TD>
              <TD>{lead.source ?? "-"}</TD>
            </tr>
          ))}
          {leads.length === 0 && (
            <tr>
              <TD className="text-center text-slate-500" colSpan={6}>
                No leads match the current filters.
              </TD>
            </tr>
          )}
        </TBody>
      </Table>
    </div>
  );
}
