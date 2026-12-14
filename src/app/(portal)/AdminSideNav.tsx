"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type Item = { href: string; label: string; exact?: boolean; badge?: number };
export type SideGroup = { title: string; items: Item[] };

export default function AdminSideNav({ groups }: { groups: SideGroup[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (l: Item) => (l.exact ? path === l.href : path === l.href || path.startsWith(l.href + "/"));
  const items = groups.flatMap((g) => g.items);
  const current = items.find(isActive)?.label ?? "Menu";
  const waiting = items.reduce((n, l) => n + (l.badge ?? 0), 0);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <nav className={`pt-side${open ? " open" : ""}`} aria-label="Administration">
      <button type="button" className="pt-side-btn" aria-expanded={open} aria-controls="admin-menu" onClick={() => setOpen(!open)}>
        <b>{current}</b>
        {waiting > 0 && <span className="pt-badge" aria-label={`${waiting} waiting`}>{waiting}</span>}
        <i className="pt-burger" aria-hidden="true"><span /><span /><span /></i>
        <span className="pt-sr">{open ? "Close menu" : "Open menu"}</span>
      </button>
      <div className="pt-side-list" id="admin-menu">
      {groups.map((g) => (
        <div key={g.title} className="pt-side-group">
          <p className="pt-side-title">{g.title}</p>
          <ul>
            {g.items.map((l) => {
              const active = isActive(l);
              return (
                <li key={l.href}>
                  <Link href={l.href} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}>
                    {l.label}
                    {l.badge ? <span className="pt-badge" aria-label={`${l.badge} waiting`}>{l.badge}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      </div>
    </nav>
  );
}
