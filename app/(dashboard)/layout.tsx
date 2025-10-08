import Link from "next/link";
import { ReactNode } from "react";
import { requireUser } from "../../lib/auth/session";

const navItems = [
  { href: "/leads", label: "Leads" },
  { href: "/leads?queue=unassigned", label: "Queues" },
  { href: "/admin/users", label: "Admin" }
];

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-xl font-semibold text-slate-900">
            OpsDB
          </Link>
          <nav className="flex gap-4 text-sm font-medium text-slate-600">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} className="hover:text-slate-900">
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="text-sm text-slate-600">{user.role.toUpperCase()}</div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
