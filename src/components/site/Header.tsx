"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { PAGES } from "./contact-details";

/**
 * Every page in one line of glass tabs: at the top on wide screens, floating at the foot on phones and tablets. A gold highlight glides to the tab under the
 * pointer and rests on the current page. On wider screens each tab also lists the sections of its page.
 */
export default function Header() {
  const pathname = usePathname();
  const [solid, setSolid] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [glide, setGlide] = useState({ left: 0, top: 0, width: 0, height: 0 });
  const [ready, setReady] = useState(false);
  const tabs = useRef<(HTMLLIElement | null)[]>([]);
  const current = PAGES.findIndex((p) => (p.href === "/" ? pathname === "/" : pathname === p.href || pathname.startsWith(`${p.href}/`)));
  const lit = hover ?? current;

  const measure = useCallback(() => {
    const tab = tabs.current[lit];
    setGlide(tab ? { left: tab.offsetLeft, top: tab.offsetTop, width: tab.offsetWidth, height: tab.offsetHeight } : { left: 0, top: 0, width: 0, height: 0 });
  }, [lit]);

  useEffect(() => {
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  // The highlight appears in place on arrival and only glides after that.
  useEffect(() => {
    if (!glide.width) return;
    const timer = window.setTimeout(() => setReady(true), 100);
    return () => window.clearTimeout(timer);
  }, [glide.width]);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Dropping focus on click stops a section list staying open over the new page.
  const done = () => {
    setHover(null);
    (document.activeElement as HTMLElement | null)?.blur();
  };

  return (
    <header className={`hd${solid ? " hd-solid" : ""}`}>
      <div className="hd-bar">
        <Link href="/" className="brand" aria-label="WAJIBU home">
          <Image src="/images/wajibu_logo.jpeg" alt="" width={44} height={44} priority />
          <span>WAJIBU</span>
        </Link>

        <nav aria-label="Main" className="nav">
          <ul onMouseLeave={() => setHover(null)}>
            <li aria-hidden="true" role="presentation" className={`nav-glide${ready ? " ready" : ""}`} style={{ translate: `${glide.left}px ${glide.top}px`, width: glide.width, height: glide.height }} />
            {PAGES.map((p, i) => (
              <li
                key={p.href}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
              >
                <Link href={p.href} className={`nav-page${i === lit ? " lit" : ""}`} aria-current={i === current ? "page" : undefined} onClick={done}>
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
      </div>
    </header>
  );
}
