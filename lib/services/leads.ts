import { z } from "zod";
import { withUserId } from "../db/pool";
import type { SessionUser } from "../auth/rbac";
import { assertCanAssign, assertCanRecycle } from "../auth/rbac";
import type { TimelineEntry } from "../types";

const SORTS = {
  "last_touch": "last_touch_at desc",
  "score": "score desc",
  "stage": "stage asc"
} as const;

const listSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(25),
  queue: z
    .enum(["unassigned", "working", "team", "nurture", "recycle"]).optional(),
  stage: z.string().optional(),
  search: z.string().optional(),
  sort: z.enum(["last_touch", "score", "stage"]).optional()
});

const stageTransitions = new Map<string, string[]>([
  ["new", ["working", "nurture", "disqualified", "won", "lost"]],
  ["working", ["nurture", "won", "lost", "recycle"]],
  ["nurture", ["working", "lost", "recycle"]],
  ["recycle", ["working"]]
]);

export function canTransition(from: string, to: string) {
  if (from === to) return true;
  const allowed = stageTransitions.get(from);
  if (!allowed) return true;
  return allowed.includes(to);
}

export async function listLeads(query: unknown, user: SessionUser) {
  const parsed = listSchema.parse(query);
  const client = await withUserId(user.id, user.role);
  try {
    const params: any[] = [];
    const where: string[] = [];

    if (parsed.queue) {
      params.push(parsed.queue);
      where.push(`queue = $${params.length}`);
    }

    if (parsed.stage) {
      params.push(parsed.stage);
      where.push(`stage = $${params.length}`);
    }

    if (parsed.search) {
      params.push(`%${parsed.search}%`);
      where.push(`(name ilike $${params.length} or domain ilike $${params.length})`);
    }

    const whereClause = where.length ? `where ${where.join(" and ")}` : "";
    const offset = (parsed.page - 1) * parsed.pageSize;
    params.push(parsed.pageSize, offset);

    const sortExpression = parsed.sort ? SORTS[parsed.sort] : SORTS.last_touch;
    const { rows } = await client.query(
      `select id, name, stage, score, owner_id, queue, source, last_touch_at
       from leads_overview
       ${whereClause}
       order by ${sortExpression}
       limit $${params.length - 1}
       offset $${params.length}`,
      params
    );

    return rows;
  } finally {
    client.release();
  }
}

const claimSchema = z.object({
  capacityLimit: z.number().min(1).max(100).default(50)
});

export async function claimLead(id: string, body: unknown, user: SessionUser) {
  const { capacityLimit } = claimSchema.parse(body ?? {});
  const client = await withUserId(user.id, user.role);
  try {
    const { rows: counts } = await client.query(
      `select count(*)::int as total
       from leads
       where owner_id = $1 and queue = 'working'`,
      [user.id]
    );

    if (counts[0]?.total >= capacityLimit) {
      throw new Error("Capacity exceeded");
    }

    const { rows } = await client.query(
      `select * from claim_lead($1, $2) as lead`,
      [id, user.id]
    );

    if (!rows.length) {
      throw new Error("Lead not available to claim");
    }

    return rows[0];
  } finally {
    client.release();
  }
}

const assignSchema = z.object({
  toUserId: z.string().uuid(),
  reason: z.string().min(3)
});

export async function assignLead(id: string, body: unknown, user: SessionUser) {
  assertCanAssign(user);
  const { toUserId, reason } = assignSchema.parse(body);
  const client = await withUserId(user.id, user.role);
  try {
    const { rows } = await client.query(
      `select * from reassign_lead($1, $2, $3)`,
      [id, toUserId, reason]
    );
    if (!rows.length) {
      throw new Error("Lead not found");
    }
    return rows[0];
  } finally {
    client.release();
  }
}

const recycleSchema = z.object({
  reason: z.string().min(3)
});

export async function recycleLead(id: string, body: unknown, user: SessionUser) {
  assertCanRecycle(user);
  const { reason } = recycleSchema.parse(body);
  const client = await withUserId(user.id, user.role);
  try {
    const current = await client.query<{ stage: string }>(
      `select stage from leads where id = $1`,
      [id]
    );
    const stage = current.rows[0]?.stage ?? "recycle";
    if (!canTransition(stage, "recycle")) {
      throw new Error(`Cannot move from ${stage} to recycle`);
    }
    const { rows } = await client.query(
      `select * from recycle_lead($1, $2)`,
      [id, reason]
    );
    if (!rows.length) {
      throw new Error("Lead not found");
    }
    return rows[0];
  } finally {
    client.release();
  }
}

export async function getTimeline(id: string, user: SessionUser): Promise<TimelineEntry[]> {
  const client = await withUserId(user.id, user.role);
  try {
    const { rows } = await client.query<TimelineEntry>(
      `select * from lead_timeline where lead_id = $1 order by created_at desc`,
      [id]
    );
    return rows;
  } finally {
    client.release();
  }
}

export async function getLeadDetail(id: string, user: SessionUser) {
  const client = await withUserId(user.id, user.role);
  try {
    const { rows } = await client.query(
      `select * from lead_detail where id = $1`,
      [id]
    );
    if (!rows.length) {
      return null;
    }
    await client.query("select record_lead_view($1, $2)", [id, user.id]);
    return rows[0];
  } finally {
    client.release();
  }
}

const noteSchema = z.object({
  leadId: z.string().uuid(),
  body: z.string().min(1),
  visibility: z.enum(["internal", "external"]).default("internal")
});

export async function addNote(body: unknown, user: SessionUser) {
  const parsed = noteSchema.parse(body);
  const client = await withUserId(user.id, user.role);
  try {
    const { rows } = await client.query(
      `select * from insert_note($1, $2, $3)`,
      [parsed.leadId, parsed.body, parsed.visibility]
    );
    return rows[0];
  } finally {
    client.release();
  }
}

const enrollSchema = z.object({
  sequence_id: z.string().uuid()
});

export async function enrollLead(id: string, body: unknown, user: SessionUser) {
  const { sequence_id } = enrollSchema.parse(body);
  const client = await withUserId(user.id, user.role);
  try {
    const current = await client.query<{ stage: string }>(
      `select stage from leads where id = $1`,
      [id]
    );
    const stage = current.rows[0]?.stage ?? "working";
    if (!canTransition(stage, "working")) {
      throw new Error(`Cannot enroll lead while in ${stage}`);
    }
    const { rows } = await client.query(
      `select * from enroll_lead_in_sequence($1, $2)`,
      [id, sequence_id]
    );
    return rows[0];
  } finally {
    client.release();
  }
}

const AUTOMATION_USER_ID = "00000000-0000-0000-0000-000000000005";

const ghlEventSchema = z.object({
  lead_id: z.string().uuid(),
  status: z.enum(["sent", "delivered", "replied", "unsubscribed"]),
  payload: z.record(z.any())
});

export async function handleGhlWebhook(body: unknown) {
  const event = ghlEventSchema.parse(body);
  const client = await withUserId(AUTOMATION_USER_ID, "automation");
  try {
    await client.query("select process_ghl_event($1, $2, $3)", [
      event.lead_id,
      event.status,
      event.payload
    ]);
  } finally {
    client.release();
  }
}

const apolloImportSchema = z.object({
  leads: z
    .array(
      z.object({
        lead: z.object({
          id: z.string().uuid(),
          email: z.string().email(),
          stage: z.string(),
          score: z.number().optional()
        }),
        company: z.object({
          id: z.string().uuid(),
          name: z.string(),
          domain: z.string().optional().nullable()
        }),
        contact: z.object({
          id: z.string().uuid(),
          name: z.string(),
          title: z.string().optional().nullable(),
          phone: z.string().optional().nullable()
        })
      })
    )
    .min(1)
});

export async function handleApolloImport(body: unknown) {
  const payload = apolloImportSchema.parse(body);
  const client = await withUserId(AUTOMATION_USER_ID, "automation");
  try {
    await client.query("begin");
    for (const record of payload.leads) {
      await client.query("select import_lead($1)", [record]);
    }
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

