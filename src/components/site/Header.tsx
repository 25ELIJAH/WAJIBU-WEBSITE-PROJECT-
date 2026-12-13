"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ADDRESS, EMAIL, MAIL_HREF, PAGES, PHONE, PHONE_HREF } from "./contact-details";

/**
 * A quiet bar with the logo, the name of the page you are on and one "Menu" control. The menu opens as a full screen
 * index: large page names beside a London view that moves to match the page under the pointer.
 */
export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const [view, setView] = useState(PAGES[0].view);
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const current = PAGES.find((p) => p.href === pathname);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // While the menu is open the page behind it stays still, and Escape closes it.
  useEffect(() => {
    if (!open) return;
    setView(current?.view ?? PAGES[0].view);
    document.body.style.overflow = "hidden";
    menuRef.current?.querySelector("a")?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, current]);

  return (
    <header className={`hd${solid ? " hd-solid" : ""}${open ? " hd-open" : ""}`}>
      <div className="hd-bar">
        <Link href="/" className="brand" aria-label="WAJIBU home">
          <Image src="/images/wajibu_logo.jpeg" alt="" width={44} height={44} priority />
          <span>WAJIBU</span>
        </Link>
        {current && current.href !== "/" && <span className="hd-here">{current.label}</span>}
        <div className="hd-actions">
          <Link href="/login" className="hd-link">
            Client portal
          </Link>
          <Link href="/contact" className="hd-link">
            Book a consultation
          </Link>
          <button ref={toggleRef} type="button" className="hd-toggle" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>
            {open ? "Close" : "Menu"}
            <i aria-hidden="true" />
          </button>
        </div>
      </div>

      <div id="site-menu" ref={menuRef} className="menu" hidden={!open}>
        <nav aria-label="Main" className="menu-list">
          {PAGES.map((p) => (
            <Link key={p.href} href={p.href} aria-current={p.href === pathname ? "page" : undefined} onClick={() => setOpen(false)} onMouseEnter={() => setView(p.view)} onFocus={() => setView(p.view)}>
              {p.label}
            </Link>
          ))}
          <Link href="/login" onClick={() => setOpen(false)}>
            Client portal
          </Link>
        </nav>
        <div className="menu-side">
          {open && <Image src="/images/london.jpg" alt="The Thames and Westminster, London" fill sizes="50vw" style={{ objectFit: "cover", objectPosition: view }} />}
          <address>
            <span>{ADDRESS}</span>
            <a href={MAIL_HREF} target="_blank" rel="noopener noreferrer">
              {EMAIL}
            </a>
            <a href={PHONE_HREF}>{PHONE}</a>
          </address>
        </div>
      </div>
    </header>
  );
}
