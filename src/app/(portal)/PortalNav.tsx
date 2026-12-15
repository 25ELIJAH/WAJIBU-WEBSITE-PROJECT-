"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "./icons";

const ICON: Record<string, IconName> = { "/portal": "overview", "/portal/directory": "directory" };

export default function PortalNav({ links }: { links: { href: string; label: string; exact?: boolean; badge?: number }[] }) {
  const path = usePathname();
  return (
    <>
      {links.map((l) => {
        const active = l.exact ? path === l.href : path === l.href || path.startsWith(l.href + "/");
        return (
          <Link key={l.href} href={l.href} aria-current={active ? "page" : undefined}>
            {ICON[l.href] && <Icon name={ICON[l.href]} size={16} />}{l.label}
            {l.badge ? <span className="pt-badge" aria-label={`${l.badge} waiting`}>{l.badge}</span> : null}
          </Link>
        );
      })}
    </>
  );
}
