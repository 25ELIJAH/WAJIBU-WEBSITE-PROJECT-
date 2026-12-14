"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/**
 * The home page header. A London film fills the frame, faded on the side that carries the words.
 *
 * The film is public/videos/london.mp4 (MP4, H.264, ideally under 8 MB, no sound). The current one is
 * "Downtown London at Night" by George Morina, free to use under the Pexels licence:
 * https://www.pexels.com/video/downtown-london-at-night-5844901/
 * Without the file, the London photograph is shown with a slow pan.
 */
export default function Hero({ film, children }: { film: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!film || !v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // React leaves `muted` off server rendered video, which stops autoplay, so set it here before loading.
    v.muted = true;
    v.src = "/videos/london.mp4";
    v.play().catch(() => {});
  }, [film]);

  return (
    <section className="hero">
      <Image src="/images/london.jpg" alt="" fill priority sizes="100vw" className="hero-photo" />
      <video ref={ref} className={`hero-film${playing ? " on" : ""}`} muted loop playsInline preload="none" aria-hidden="true" onPlaying={() => setPlaying(true)} />
      <div className="hero-shade" />
      <div className="wrap hero-words">{children}</div>
      <Link href="/contact" className="btn hero-book">
        Book a consultation
      </Link>
    </section>
  );
}
