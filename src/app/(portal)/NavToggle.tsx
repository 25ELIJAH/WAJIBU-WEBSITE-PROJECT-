"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Top bar links: in a row on laptops, behind a three line button on phones and small tablets. */
export default function NavToggle({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <div className={`pt-navbox${open ? " open" : ""}`}>
      <button type="button" className="pt-nav-btn" aria-expanded={open} aria-controls="portal-links" onClick={() => setOpen(!open)}>
        <i className="pt-burger" aria-hidden="true"><span /><span /><span /></i>
        <span className="pt-sr">{open ? "Close menu" : "Open menu"}</span>
      </button>
      <div className="pt-nav-list" id="portal-links" onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
        {children}
      </div>
    </div>
  );
}
