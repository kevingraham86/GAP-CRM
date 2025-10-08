import { NextRequest } from "next/server";
import { enrollLead } from "../../../../../lib/services/leads";
import { getSessionUser } from "../../../../../lib/auth/session";
import { error, json } from "../../../../../lib/api/response";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) {
    return error("Unauthorized", 401);
  }
  const body = await req.json().catch(() => ({}));
  try {
    const enrollment = await enrollLead(params.id, body, user);
    return json({ data: enrollment });
  } catch (err: any) {
    return error(err.message, 400);
  }
}
