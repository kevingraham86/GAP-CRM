export type UUID = string;

export interface Lead {
  id: UUID;
  company_id: UUID | null;
  contact_id: UUID | null;
  owner_id: UUID | null;
  queue: "unassigned" | "working" | "team" | "nurture" | "recycle";
  stage: string;
  score: number | null;
  source: string | null;
  do_not_contact: boolean;
  created_at: string;
  updated_at: string;
  last_touch_at: string | null;
}

export interface Note {
  id: UUID;
  lead_id: UUID;
  author_user_id: UUID | null;
  author_agent: string | null;
  type: "manual" | "auto";
  visibility: "internal" | "external";
  body_md: string;
  created_at: string;
}

export interface Activity {
  id: UUID;
  lead_id: UUID;
  actor: string;
  kind: string;
  payload_json: unknown;
  created_at: string;
}

export interface TimelineEntry extends Activity {
  entry_type: "note" | "activity";
  body_md?: string;
  visibility?: "internal" | "external";
}

export interface Database {}
