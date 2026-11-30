/** The top of a charity card: its first photo, or a monogram of its name when it has none. */
export default function CharityMark({ name, file }: { name: string; file?: string | null }) {
  if (file) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="pt-mark" src={`/api/portal/photo/${file}`} alt="" loading="lazy" />;
  }
  const initials = name.replace(/\(.*?\)/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return <div className="pt-mark mono" aria-hidden="true">{initials}</div>;
}
