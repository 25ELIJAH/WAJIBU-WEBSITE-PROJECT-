"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const BLOCKS = ".head, .cards > *, .rows > li, .stats > div, .split > *, .tags, .table, .faq details, .cta .wrap, .doc > *, .flow";

/**
 * Sections flow in as they are scrolled to and flow out as they leave. Content is only hidden once this has run,
 * so the page reads normally without JavaScript. With reduced motion the blocks only fade, without moving.
 */
export default function Motion() {
  const pathname = usePathname();

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const main = document.getElementById("main");
    if (!main) return;

    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          if (e.isIntersecting) el.classList.add("in");
          else {
            // Leave upwards or downwards, whichever side of the screen it went off.
            el.classList.toggle("above", e.boundingClientRect.top < 0);
            el.classList.remove("in");
          }
        }
      },
      { rootMargin: "-4% 0px -6% 0px" },
    );

    const blocks: HTMLElement[] = [];
    for (const el of main.querySelectorAll<HTMLElement>(BLOCKS)) {
      if (el.parentElement?.closest(".rv") || el.querySelector(".rows, .cards, .head")) continue;
      // What is already on screen is shown straight away, so nothing blinks on arrival.
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("in");
      el.style.setProperty("--d", `${(Array.from(el.parentElement!.children).indexOf(el) % 4) * 90}ms`);
      el.classList.add("rv");
      blocks.push(el);
      seen.observe(el);
    }

    return () => {
      seen.disconnect();
      for (const el of blocks) el.classList.remove("rv", "in", "above");
    };
  }, [pathname]);

  return null;
}
