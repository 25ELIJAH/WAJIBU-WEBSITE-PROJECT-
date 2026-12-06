"use client";

import { useEffect, useRef } from "react";

/**
 * The looping green-and-gold video behind a page's header, with a shade that darkens it for the text and fades its
 * bottom edge into the colour of the section below (`fade`, default the cream used by the page body).
 * React leaves the `muted` attribute off server-rendered video, which can stop autoplay, so it is set here.
 */
export default function HeroVideo({ fade = "#F8F5F0" }: { fade?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    v.play().catch(() => {});
  }, []);
  return (
    <>
      <video ref={ref} className="ihv" autoPlay muted loop playsInline preload="auto" aria-hidden="true">
        <source src="/videos/hero.mp4" type="video/mp4" />
      </video>
      <div className="ihv-shade" aria-hidden="true" style={{ ["--ihv-fade" as string]: fade } as React.CSSProperties} />
    </>
  );
}
