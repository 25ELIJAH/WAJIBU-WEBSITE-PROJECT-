"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/**
 * The home page header. A London film fills the frame, faded on the side that carries the words.
 *
 * The film is public/videos/london.mp4 (MP4, H.264, ideally under 8 MB, no sound). The current one is
 * "Iconic Tower Bridge at Sunset in London" by Sutha Hasan, free to use under the Pexels licence:
 * https://www.pexels.com/video/iconic-tower-bridge-at-sunset-in-london-28949705/
 * Raise the number after ?v= when the file is swapped, so browsers fetch the new one.
 * Without the file, the London photograph is shown with a slow pan.
 */
export default function Hero({ film, children }: { film: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!film || !v) return;
    // React leaves `muted` off server rendered video, which stops autoplay, so set it here before loading.
    v.muted = true;
    v.src = "/videos/london.mp4?v=2";
    // Start now, again on returning to the tab, and on the first touch for phones that hold autoplay back.
    const play = () => {
      if (!document.hidden) v.play().catch(() => {});
    };
    play();
    document.addEventListener("visibilitychange", play);
    window.addEventListener("touchstart", play, { once: true, passive: true });
    return () => {
      document.removeEventListener("visibilitychange", play);
      window.removeEventListener("touchstart", play);
    };
  }, [film]);

  return (
    <section className="hero">
      <Image src="/images/london.jpg" alt="" fill priority sizes="100vw" className="hero-photo" />
      <video
        ref={ref}
        className={`hero-film${shown ? " on" : ""}`}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        onPlaying={() => setShown(true)}
      />
      <div className="hero-shade" />
      <div className="wrap hero-words">{children}</div>
      <Link href="/contact" className="btn hero-book">
        Book a consultation
      </Link>
    </section>
  );
}
