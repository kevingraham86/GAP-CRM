import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "../../../lib/supabase/server";

export default async function SignInPage() {
  const supabase = createServerSupabaseClient();
  const {
    data: { session }
  } = await supabase.auth.getSession();

  const handleSignIn = async () => {
    "use server";
    const supabaseServer = createServerSupabaseClient();
    const { data, error } = await supabaseServer.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/leads`
      }
    });
    if (error) {
      throw error;
    }
    if (data?.url) {
      redirect(data.url);
    }
  };

  return (
    <form action={handleSignIn} className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="rounded-xl border border-slate-200 bg-white p-10 shadow-lg">
        <h1 className="text-2xl font-semibold text-slate-900">Sign in to OpsDB CRM</h1>
        <p className="mt-2 text-sm text-slate-600">Use your Google account to authenticate via Supabase.</p>
        <button className="mt-6 rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground shadow">
          Continue with Google
        </button>
        {session && <p className="mt-4 text-xs text-slate-500">Already signed in. Continue to leads.</p>}
      </div>
    </form>
  );
}
