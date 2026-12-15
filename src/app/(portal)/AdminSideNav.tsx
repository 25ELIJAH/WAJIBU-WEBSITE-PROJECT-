"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Icon, { type IconName } from "./icons";

type Item = { href: string; label: string; exact?: boolean; badge?: number };
export type SideGroup = { title: string; items: Item[] };

// every admin address ends in the name of its icon, except the overview itself
const iconFor = (href: string) => (href.split("/")[2] ?? "overview") as IconName;
const matches = (path: string, l: Item) => (l.exact ? path === l.href : path === l.href || path.startsWith(l.href + "/"));

/** "Where am I": the section and page, shown above each admin screen. */
export function AdminPageMark({ groups }: { groups: SideGroup[] }) {
  const path = usePathname();
  const group = groups.find((g) => g.items.some((l) => matches(path, l)));
  const item = group?.items.find((l) => matches(path, l));
  if (!group || !item) return null;
  return (
    <div className="pt-mark-row" key={item.href}>
      <span className="pt-chip-ico"><Icon name={iconFor(item.href)} size={20} /></span>
      <span>{group.title}</span>
      <span aria-hidden="true">/</span>
      <Link href={item.href}>{item.label}</Link>
    </div>
  );
}

export default function AdminSideNav({ groups }: { groups: SideGroup[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (l: Item) => matches(path, l);
  const items = groups.flatMap((g) => g.items);
  const current = items.find(isActive);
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
        {current && <Icon name={iconFor(current.href)} />}
        <b>{current?.label ?? "Menu"}</b>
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
                    <Icon name={iconFor(l.href)} />
                    <span className="pt-side-label">{l.label}</span>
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
