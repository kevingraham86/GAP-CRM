import { NextRequest } from "next/server";
import { addNote } from "../../../lib/services/leads";
import { getSessionUser } from "../../../lib/auth/session";
import { error, json } from "../../../lib/api/response";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return error("Unauthorized", 401);
  }
  const body = await req.json().catch(() => ({}));
  try {
    const note = await addNote(body, user);
    return json({ data: note });
  } catch (err: any) {
    return error(err.message, 400);
  }
}
