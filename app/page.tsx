import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 to-slate-700 text-white">
      <div className="rounded-xl bg-white/10 p-10 backdrop-blur">
        <h1 className="text-3xl font-semibold">OpsDB CRM</h1>
        <p className="mt-2 max-w-md text-slate-100">
          Streamline insurance lead workflows with guardrails, auditability, and
          sequence automation. Sign in to access your workspace.
        </p>
        <div className="mt-6 flex gap-4">
          <Link
            className="rounded-md bg-brand px-4 py-2 font-medium text-brand-foreground shadow"
            href="/signin"
          >
            Sign in
          </Link>
          <Link className="rounded-md border px-4 py-2" href="/leads">
            View leads
          </Link>
        </div>
      </div>
    </main>
  );
}
