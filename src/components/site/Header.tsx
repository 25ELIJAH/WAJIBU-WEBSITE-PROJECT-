"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { PAGES } from "./contact-details";

/**
 * A floating glass bar. On wide screens every page sits in one line, the current one in gold, and each lists the sections
 * of its page. On phones and tablets three lines open the pages and portal login on a glass panel.
 */
export default function Header() {
  const pathname = usePathname();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const current = PAGES.findIndex((p) => (p.href === "/" ? pathname === "/" : pathname === p.href || pathname.startsWith(`${p.href}/`)));

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The phone menu closes on a new page and on the Escape key.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Dropping focus on click stops a section list staying open over the new page.
  const done = () => {
    setOpen(false);
    (document.activeElement as HTMLElement | null)?.blur();
  };

  return (
    <header className={`hd${solid ? " hd-solid" : ""}${open ? " hd-open" : ""}`}>
      <div className="hd-bar">
        <Link href="/" className="brand" aria-label="WAJIBU home">
          <Image src="/images/wajibu_logo.jpeg" alt="" width={44} height={44} priority />
          <span className="brand-name">
            WAJIBU
            <small>Environmental • Social • Governance</small>
          </span>
        </Link>

        <nav id="site-menu" aria-label="Main" className="nav">
          <ul>
            {PAGES.map((p, i) => (
              <li key={p.href}>
                <Link href={p.href} className={`nav-page${i === current ? " lit" : ""}`} aria-current={i === current ? "page" : undefined} onClick={done}>
                  {p.label}
                </Link>
                <div className="nav-drop">
                  {p.sections.map(([label, id]) => (
                    <Link key={id} href={`${p.href}#${id}`} onClick={done}>
                      {label}
                    </Link>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </nav>

        <Link href="/login" className="hd-login">
          Portal login
        </Link>

        <button type="button" className="hd-menu" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen((o) => !o)}>
          <span />
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}
