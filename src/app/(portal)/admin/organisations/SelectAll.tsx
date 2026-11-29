"use client";

/** Ticks or clears every row checkbox in the Organisations table. */
export default function SelectAll() {
  const set = (on: boolean) => document.querySelectorAll<HTMLInputElement>('input[name="orgId"]').forEach((b) => (b.checked = on));
  return (
    <span className="pt-row" style={{ gap: 8 }}>
      <button type="button" className="pt-btn small ghost" onClick={() => set(true)}>Select all</button>
      <button type="button" className="pt-btn small ghost" onClick={() => set(false)}>Clear</button>
    </span>
  );
}
