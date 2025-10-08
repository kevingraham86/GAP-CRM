import { NextRequest } from "next/server";
import { listLeads } from "../../../lib/services/leads";
import { getSessionUser } from "../../../lib/auth/session";
import { error, json } from "../../../lib/api/response";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return error("Unauthorized", 401);
  }
  const leads = await listLeads(Object.fromEntries(req.nextUrl.searchParams.entries()), user);
  return json({ data: leads });
}
