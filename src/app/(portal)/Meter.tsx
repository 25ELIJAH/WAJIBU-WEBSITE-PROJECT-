import type { Completeness } from "@/lib/portal/readiness";

/** A small progress bar for how complete a profile is, with what is still missing underneath. */
export default function Meter({ c, label = "Profile" }: { c: Completeness; label?: string }) {
  return (
    <div>
      <div className="pt-meter">
        <div className="pt-meter-track" role="progressbar" aria-label={`${label} completeness`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.percent}>
          <div className={`pt-meter-fill${c.percent < 100 ? " part" : ""}`} style={{ width: `${c.percent}%` }} />
        </div>
        <span className="pt-meter-label">{c.percent}%</span>
      </div>
      <p className="pt-hint" style={{ marginTop: 4 }}>
        {c.missing.length ? `Still needed: ${c.missing.join(", ")}` : `${label} is complete`}
      </p>
    </div>
  );
}
