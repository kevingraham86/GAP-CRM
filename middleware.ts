import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createMiddlewareClient } from "@supabase/auth-helpers-nextjs";
import type { Database } from "./lib/types";

const PROTECTED_PATHS = [/^\/leads/, /^\/admin/];

export async function middleware(req: NextRequest) {
  const res = NextResponse.next();
  const supabase = createMiddlewareClient<Database>({ req, res });
  await supabase.auth.getSession();

  const requiresAuth = PROTECTED_PATHS.some((path) => path.test(req.nextUrl.pathname));
  if (requiresAuth) {
    const {
      data: { session }
    } = await supabase.auth.getSession();
    if (!session) {
      const redirectUrl = req.nextUrl.clone();
      redirectUrl.pathname = "/signin";
      redirectUrl.searchParams.set("redirect", req.nextUrl.pathname);
      return NextResponse.redirect(redirectUrl);
    }
  }

  return res;
}

export const config = {
  matcher: ["/((?!_next|api/health|favicon.ico).*)"]
};
