import { NextRequest } from "next/server";
import { handleApolloImport } from "../../../../lib/services/leads";
import { error, json } from "../../../../lib/api/response";

export async function POST(req: NextRequest) {
  const payload = await req.json().catch(() => null);
  if (!payload) {
    return error("Invalid payload", 400);
  }
  try {
    await handleApolloImport(payload);
    return json({ ok: true });
  } catch (err: any) {
    return error(err.message, 400);
  }
}
