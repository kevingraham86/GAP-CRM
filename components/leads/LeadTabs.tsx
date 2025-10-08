"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const tabs = [
  { href: "/leads?queue=unassigned", label: "Unassigned" },
  { href: "/leads?queue=working", label: "My Leads" },
  { href: "/leads?queue=team", label: "Team" },
  { href: "/leads?queue=nurture", label: "Nurture" },
  { href: "/leads?queue=recycle", label: "Recycle" }
];

export function LeadTabs() {
  const pathname = usePathname();
  const params = useSearchParams();
  const queue = params?.get("queue") ?? "";
  return (
    <div className="flex gap-4 border-b border-slate-200 text-sm font-medium">
      {tabs.map((tab) => {
        const [path, query] = tab.href.split("?");
        const tabQueue = query ? new URLSearchParams(query).get("queue") : null;
        const isActive =
          pathname === path && (tabQueue ? tabQueue === queue : !queue);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`border-b-2 px-3 py-2 ${isActive ? "border-brand text-slate-900" : "border-transparent text-slate-500"}`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
