import Link from "next/link";

/** Logo and name above each sign-in style form. */
export default function AuthBrand() {
  return (
    <Link href="/" className="pt-auth-brand" aria-label="WAJIBU home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/wajibu_logo.jpeg" alt="" width={44} height={44} />
      <b>WAJIBU</b>
    </Link>
  );
}
