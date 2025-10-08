import { createServerSupabaseClient } from "../supabase/server";
import { getSessionUser } from "../auth/session";

export async function getApiContext() {
  const supabase = createServerSupabaseClient();
  const user = await getSessionUser();
  return { supabase, user };
}
