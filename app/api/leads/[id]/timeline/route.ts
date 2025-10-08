import { getTimeline } from "../../../../../lib/services/leads";
import { getSessionUser } from "../../../../../lib/auth/session";
import { error, json } from "../../../../../lib/api/response";

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) {
    return error("Unauthorized", 401);
  }
  const entries = await getTimeline(params.id, user);
  return json({ data: entries });
}
