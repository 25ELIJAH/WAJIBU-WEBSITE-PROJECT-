"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string; exact?: boolean; badge?: number };
export type SideGroup = { title: string; items: Item[] };

export default function AdminSideNav({ groups }: { groups: SideGroup[] }) {
  const path = usePathname();
  return (
    <nav className="pt-side" aria-label="Administration">
      {groups.map((g) => (
        <div key={g.title} className="pt-side-group">
          <p className="pt-side-title">{g.title}</p>
          <ul>
            {g.items.map((l) => {
              const active = l.exact ? path === l.href : path === l.href || path.startsWith(l.href + "/");
              return (
                <li key={l.href}>
                  <Link href={l.href} aria-current={active ? "page" : undefined}>
                    {l.label}
                    {l.badge ? <span className="pt-badge" aria-label={`${l.badge} waiting`}>{l.badge}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
