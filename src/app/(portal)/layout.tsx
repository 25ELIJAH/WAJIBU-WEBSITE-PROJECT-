import type { Metadata } from "next";
import Link from "next/link";
import "./portal.css";
import SiteFooter from "@/components/SiteFooter";
import PortalNav from "./PortalNav";
import AdminSideNav, { type SideGroup } from "./AdminSideNav";
import { getCurrentUser } from "@/lib/portal/session";
import { db } from "@/lib/portal/db";
import { logout } from "./auth-actions";

const FONTS =
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400&family=Inter:wght@300;400;500;600;700&display=swap";

export const metadata: Metadata = {
  title: { default: "WAJIBU Charity Portal", template: "%s | WAJIBU Portal" },
  robots: { index: false, follow: false },
};

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const unread = user ? await db.notification.count({ where: { userId: user.id, readAt: null } }) : 0;
  // Work waiting for WAJIBU: shown as numbers on the admin navigation so nothing is missed.
  const [pendingAccess, pendingDeletions, newConnections] =
    user?.role === "ADMIN"
      ? await Promise.all([
          db.accessRequest.count({ where: { status: "PENDING" } }),
          db.deletionRequest.count({ where: { status: "PENDING" } }),
          db.connection.count({ where: { status: "NEW" } }),
        ])
      : [0, 0, 0];

  // Administrators get a grouped side menu; everyone else keeps the top bar.
  const adminGroups: SideGroup[] = [
    {
      title: "Work",
      items: [
        { href: "/admin", label: "Overview", exact: true },
        { href: "/admin/requests", label: "Requests", badge: pendingAccess + pendingDeletions },
        { href: "/admin/connections", label: "Connections", badge: newConnections },
      ],
    },
    {
      title: "Directory",
      items: [
        { href: "/admin/organisations", label: "Organisations" },
        { href: "/admin/import", label: "Import" },
        { href: "/admin/sectors", label: "Sectors" },
        { href: "/admin/announce", label: "Announce" },
      ],
    },
    {
      title: "Oversight",
      items: [
        { href: "/admin/search", label: "Search" },
        { href: "/admin/reports", label: "Reports" },
        { href: "/admin/activity", label: "Activity" },
        { href: "/admin/status", label: "Status" },
        { href: "/admin/staff", label: "Staff" },
        { href: "/admin/security", label: "Security" },
      ],
    },
  ];
  const links =
    user?.role === "ADMIN"
      ? []
      : user?.role === "COMPANY"
        ? [
            { href: "/portal", label: "Dashboard", exact: true },
            { href: "/portal/directory", label: "Charity Directory" },
          ]
        : user?.role === "CHARITY"
          ? [{ href: "/portal", label: "My Profile", exact: true }]
          : [];

  return (
    <div className="pt">
      <link rel="stylesheet" href={FONTS} precedence="default" />
      <a href="#main" className="pt-skip">Skip to main content</a>
      <header className="pt-head">
        <div className="pt-head-in">
          <Link href={user ? (user.role === "ADMIN" ? "/admin" : "/portal") : "/"} className="pt-brand" aria-label="WAJIBU">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/wajibu_logo.jpeg" alt="" width={42} height={42} />
            <span>
              <b>WAJIBU</b>
              <span>Charity Portal</span>
            </span>
          </Link>
          <nav className="pt-nav" aria-label="Portal">
            {user ? (
              <>
                <PortalNav links={links} />
                <Link href="/portal/notifications">
                  Notifications{unread > 0 && <span className="pt-badge">{unread}</span>}
                </Link>
                <Link href="/help">Help</Link>
                <Link href="/portal/account">Account</Link>
                <form action={logout}>
                  <button type="submit">Sign out</button>
                </form>
              </>
            ) : (
              <>
                <Link href="/">Main site</Link>
                <Link href="/help">How it works</Link>
                <Link href="/request-access">Request access</Link>
                <Link href="/login">Sign in</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      {user?.role === "ADMIN" ? (
        <div className="pt-shell">
          <AdminSideNav groups={adminGroups} />
          <div className="pt-shell-body">{children}</div>
        </div>
      ) : (
        children
      )}
      <SiteFooter />
    </div>
  );
}
