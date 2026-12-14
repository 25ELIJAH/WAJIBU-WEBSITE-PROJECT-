"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import "./interactions.css";

const PRESSABLE = ".btn, .hd-login, .nav-page, .nav-drop a, .news button, .tabs button, .to-top, .pt-btn";

/**
 * Small feedback used across the website and the portal: a ripple where a button is pressed, a spinner while a
 * form is sent, a skeleton while a slow page loads, and a way back to the top.
 */
export default function Interactions() {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);
  const [far, setFar] = useState(false);

  useEffect(() => setLoading(false), [pathname]);

  useEffect(() => {
    let timer: number | undefined;

    const ripple = (e: PointerEvent) => {
      const button = (e.target as Element).closest<HTMLElement>(PRESSABLE);
      if (!button || (button as HTMLButtonElement).disabled) return;
      const box = button.getBoundingClientRect();
      const size = Math.max(box.width, box.height) * 2.2;
      const holder = document.createElement("span");
      holder.className = "ripple";
      holder.setAttribute("aria-hidden", "true");
      Object.assign(holder.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, borderRadius: getComputedStyle(button).borderRadius });
      const wave = document.createElement("i");
      Object.assign(wave.style, { width: `${size}px`, height: `${size}px`, left: `${e.clientX - box.left - size / 2}px`, top: `${e.clientY - box.top - size / 2}px` });
      holder.appendChild(wave);
      document.body.appendChild(holder);
      wave.animate([{ transform: "scale(0)", opacity: 0.45 }, { transform: "scale(1)", opacity: 0 }], { duration: 550, easing: "ease-out" }).onfinish = () => holder.remove();
      window.setTimeout(() => holder.remove(), 900);
    };

    // Only a link to another page of this site can show the skeleton, and only if that page takes a moment.
    const follow = (e: MouseEvent) => {
      if (e.defaultPrevented && !(e.target as Element).closest("a")) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin || url.pathname === location.pathname || url.pathname.startsWith("/api/") || url.pathname.includes(".")) return;
      window.clearTimeout(timer);
      const from = location.pathname;
      timer = window.setTimeout(() => {
        if (location.pathname !== from) return;
        setLoading(true);
        timer = window.setTimeout(() => setLoading(false), 8000);
      }, 180);
    };

    const sending = (e: SubmitEvent) => {
      const button = e.submitter;
      if (!button?.matches(PRESSABLE)) return;
      button.classList.add("is-busy");
      window.setTimeout(() => button.classList.remove("is-busy"), 4000);
    };

    const scroll = () => setFar(window.scrollY > 700);

    scroll();
    document.addEventListener("pointerdown", ripple);
    document.addEventListener("click", follow, true);
    document.addEventListener("submit", sending);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", ripple);
      document.removeEventListener("click", follow, true);
      document.removeEventListener("submit", sending);
      window.removeEventListener("scroll", scroll);
    };
  }, []);

  return (
    <>
      {loading && (
        <div className="skeleton" role="status" aria-label="Loading">
          <b />
          <i />
          <i />
          <div>
            <u />
            <u />
            <u />
          </div>
        </div>
      )}
      {far && (
        <button type="button" className="to-top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          Back to top
        </button>
      )}
    </>
  );
}
