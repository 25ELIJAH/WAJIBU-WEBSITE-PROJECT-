"use client";

import { useEffect, useRef } from "react";

/** The London film from the home page, playing behind the sign-in code card. The photograph shows until it loads. */
export default function FilmBackground() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    // React leaves `muted` off server rendered video, which stops autoplay, so set it here before loading.
    v.muted = true;
    v.src = "/videos/london.mp4?v=2";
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
  }, []);

  return (
    <div className="otp-film" aria-hidden="true">
      <video ref={ref} muted loop playsInline preload="none" poster="/images/london.jpg" />
    </div>
  );
}
