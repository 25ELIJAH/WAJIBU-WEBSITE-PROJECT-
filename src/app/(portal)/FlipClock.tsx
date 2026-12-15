"use client";

import { useEffect, useMemo, useRef, useState } from "react";

/* A small flip clock on frosted glass. It can be dragged anywhere and set to any time zone. Both choices are kept on this device. */

const STORE = "wajibu_clock";

// Countries, regions and short names people type, matched to a time zone.
const PLACES: Record<string, string> = {
  uk: "Europe/London", "united kingdom": "Europe/London", england: "Europe/London", scotland: "Europe/London", wales: "Europe/London", britain: "Europe/London", gmt: "Europe/London",
  ireland: "Europe/Dublin", france: "Europe/Paris", germany: "Europe/Berlin", spain: "Europe/Madrid", italy: "Europe/Rome", netherlands: "Europe/Amsterdam", belgium: "Europe/Brussels",
  switzerland: "Europe/Zurich", sweden: "Europe/Stockholm", norway: "Europe/Oslo", denmark: "Europe/Copenhagen", finland: "Europe/Helsinki", poland: "Europe/Warsaw", portugal: "Europe/Lisbon",
  greece: "Europe/Athens", turkey: "Europe/Istanbul", russia: "Europe/Moscow", ukraine: "Europe/Kyiv",
  egypt: "Africa/Cairo", nigeria: "Africa/Lagos", ghana: "Africa/Accra", kenya: "Africa/Nairobi", eat: "Africa/Nairobi", uganda: "Africa/Kampala", tanzania: "Africa/Dar_es_Salaam", ethiopia: "Africa/Addis_Ababa",
  rwanda: "Africa/Kigali", "south africa": "Africa/Johannesburg", morocco: "Africa/Casablanca", senegal: "Africa/Dakar", zambia: "Africa/Lusaka", zimbabwe: "Africa/Harare", cameroon: "Africa/Douala",
  uae: "Asia/Dubai", "united arab emirates": "Asia/Dubai", "saudi arabia": "Asia/Riyadh", qatar: "Asia/Qatar", israel: "Asia/Jerusalem", india: "Asia/Kolkata", pakistan: "Asia/Karachi",
  bangladesh: "Asia/Dhaka", "sri lanka": "Asia/Colombo", nepal: "Asia/Kathmandu", china: "Asia/Shanghai", "hong kong": "Asia/Hong_Kong", singapore: "Asia/Singapore", malaysia: "Asia/Kuala_Lumpur",
  indonesia: "Asia/Jakarta", thailand: "Asia/Bangkok", vietnam: "Asia/Ho_Chi_Minh", philippines: "Asia/Manila", japan: "Asia/Tokyo", jst: "Asia/Tokyo", "south korea": "Asia/Seoul", korea: "Asia/Seoul",
  australia: "Australia/Sydney", "new zealand": "Pacific/Auckland", usa: "America/New_York", "united states": "America/New_York", america: "America/New_York", est: "America/New_York", pst: "America/Los_Angeles",
  california: "America/Los_Angeles", texas: "America/Chicago", canada: "America/Toronto", mexico: "America/Mexico_City", brazil: "America/Sao_Paulo", argentina: "America/Argentina/Buenos_Aires",
  chile: "America/Santiago", colombia: "America/Bogota", peru: "America/Lima", jamaica: "America/Jamaica", hawaii: "Pacific/Honolulu", utc: "UTC",
};

const valid = (zone: string) => {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
};

const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const cityOf = (zone: string) => (zone.split("/").pop() ?? zone).replace(/_/g, " ");

function clockParts(zone: string, now: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "numeric", minute: "2-digit", hour12: true }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { hour: get("hour").padStart(2, "0"), minute: get("minute").padStart(2, "0"), period: get("dayPeriod").toUpperCase().replace(/\./g, "") };
}

/** One two-digit card. When the value changes the old number folds away and the new one falls into place. */
function Card({ value, label }: { value: string; label?: string }) {
  const [shown, setShown] = useState({ cur: value, old: value, run: 0 });
  useEffect(() => {
    setShown((s) => (s.cur === value ? s : { cur: value, old: s.cur, run: s.run + 1 }));
  }, [value]);
  useEffect(() => {
    if (!shown.run) return;
    const t = setTimeout(() => setShown((s) => ({ ...s, old: s.cur })), 620);
    return () => clearTimeout(t);
  }, [shown.run]);
  const flipping = shown.old !== shown.cur;
  return (
    <span className="fc-card" aria-hidden="true">
      {label && <i className="fc-label">{label}</i>}
      <span className="fc-half top"><b>{shown.cur}</b></span>
      <span className="fc-half bot"><b>{shown.old}</b></span>
      {flipping && (
        <>
          <span key={`t${shown.run}`} className="fc-half top flap"><b>{shown.old}</b></span>
          <span key={`b${shown.run}`} className="fc-half bot flap"><b>{shown.cur}</b></span>
        </>
      )}
    </span>
  );
}

type Saved = { zone?: string; x?: number; y?: number };

export default function FlipClock() {
  const [mounted, setMounted] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [zone, setZone] = useState("");
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ dx: number; dy: number; moved: boolean } | null>(null);

  useEffect(() => {
    try {
      const s: Saved = JSON.parse(localStorage.getItem(STORE) ?? "{}");
      if (s.zone && valid(s.zone)) setZone(s.zone);
      if (typeof s.x === "number" && typeof s.y === "number") setPos({ x: s.x, y: s.y });
    } catch {
      /* a fresh start is fine */
    }
    setMounted(true);
  }, []);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const save = (patch: Saved) => {
    try {
      localStorage.setItem(STORE, JSON.stringify({ zone, ...(pos ?? {}), ...patch }));
    } catch {
      /* private browsing: it just will not be remembered */
    }
  };

  // keep it on screen when the window changes size
  useEffect(() => {
    const fit = () => {
      const el = box.current;
      if (!el || !pos) return;
      const x = Math.min(Math.max(0, pos.x), window.innerWidth - el.offsetWidth);
      const y = Math.min(Math.max(0, pos.y), window.innerHeight - el.offsetHeight);
      if (x !== pos.x || y !== pos.y) setPos({ x, y });
    };
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [pos]);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", esc);
    window.addEventListener("pointerdown", away);
    return () => {
      window.removeEventListener("keydown", esc);
      window.removeEventListener("pointerdown", away);
    };
  }, [open]);

  const active = zone || deviceZone();
  const t = useMemo(() => clockParts(active, now), [active, now]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const all: { label: string; zone: string }[] = [];
    for (const [name, z] of Object.entries(PLACES)) if (name.includes(q)) all.push({ label: `${name.replace(/\b\w/g, (c) => c.toUpperCase())}, ${cityOf(z)}`, zone: z });
    const zones: string[] = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone") ?? [];
    for (const z of zones) if (z.toLowerCase().replace(/_/g, " ").includes(q) && !all.some((a) => a.zone === z)) all.push({ label: `${cityOf(z)}, ${z.split("/")[0].replace(/_/g, " ")}`, zone: z });
    return all.filter((a) => valid(a.zone)).slice(0, 7);
  }, [query]);

  const choose = (z: string) => {
    setZone(z);
    save({ zone: z });
    setQuery("");
    setOpen(false);
  };

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button, input, ul")) return;
    const el = box.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    drag.current = { dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false };
    el.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = box.current;
    if (!d || !el) return;
    d.moved = true;
    setPos({
      x: Math.min(Math.max(0, e.clientX - d.dx), window.innerWidth - el.offsetWidth),
      y: Math.min(Math.max(0, e.clientY - d.dy), window.innerHeight - el.offsetHeight),
    });
  };
  const onUp = () => {
    if (drag.current?.moved && pos) save(pos);
    drag.current = null;
  };
  const onKey = (e: React.KeyboardEvent) => {
    const el = box.current;
    const step = e.shiftKey ? 40 : 10;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!move || !el || (e.target as HTMLElement).closest("input")) return;
    e.preventDefault();
    const r = el.getBoundingClientRect();
    const next = { x: Math.min(Math.max(0, r.left + move[0]), window.innerWidth - r.width), y: Math.min(Math.max(0, r.top + move[1]), window.innerHeight - r.height) };
    setPos(next);
    save(next);
  };
  const reset = () => {
    setPos(null);
    save({ x: undefined, y: undefined });
  };

  if (!mounted) return null;
  const left = pos ? pos.x < 130 : false;
  const right = pos ? pos.x + 80 > window.innerWidth - 130 : false;

  return (
    <div
      ref={box}
      className={`fc${pos ? " placed" : ""}${open ? " open" : ""}`}
      style={pos ? { left: pos.x, top: pos.y } : undefined}
      role="group"
      tabIndex={0}
      aria-label={`Clock, ${t.hour}:${t.minute} ${t.period}, ${cityOf(active)}. Drag to move it, or use the arrow keys.`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onKeyDown={onKey}
      onDoubleClick={(e) => !(e.target as HTMLElement).closest("button, input, ul") && reset()}
    >
      <div className="fc-face">
        <Card value={t.hour} label={t.period} />
        <span className="fc-dots" aria-hidden="true"><i /><i /></span>
        <Card value={t.minute} />
        <button type="button" className="fc-gear" aria-expanded={open} aria-label="Change the time zone" onClick={() => setOpen(!open)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 8.500a3.500 3.500 0 100 7 3.500 3.500 0 000-7zM19 12l1.800-1-1.500-2.600-2 .6a6 6 0 00-1.300-.8L15.500 6h-3l-.5 2.200a6 6 0 00-1.300.8l-2-.6L7 10l1.800 1a6 6 0 000 2L7 14l1.500 2.600 2-.6c.4.300.8.600 1.300.8l.5 2.200h3l.5-2.200c.5-.2.900-.5 1.300-.8l2 .6L20.800 14 19 13a6 6 0 000-1z" />
          </svg>
        </button>
      </div>
      <p className="fc-city">{cityOf(active)}</p>

      {open && (
        <div className={`fc-pop${left ? " l" : ""}${right ? " r" : ""}`} role="dialog" aria-label="Time zone">
          <label htmlFor="fc-q">Country, city or time zone</label>
          <input
            id="fc-q"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && matches[0] && (e.preventDefault(), choose(matches[0].zone))}
            placeholder="Japan, Kenya, Tokyo, EST"
            autoComplete="off"
            autoFocus
            maxLength={40}
          />
          {matches.length > 0 && (
            <ul>
              {matches.map((m) => (
                <li key={m.zone + m.label}>
                  <button type="button" onClick={() => choose(m.zone)}>{m.label}</button>
                </li>
              ))}
            </ul>
          )}
          {query.trim().length >= 2 && matches.length === 0 && <p className="fc-none">No match. Try a country or a city.</p>}
          <div className="fc-foot">
            <button type="button" onClick={() => choose("")}>Use this device</button>
            {pos && <button type="button" onClick={reset}>Back to centre</button>}
          </div>
        </div>
      )}
    </div>
  );
}
