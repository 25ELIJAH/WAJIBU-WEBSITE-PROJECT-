/** Line icons for the staff portal, drawn on a 24px grid and coloured by the surrounding text. */
const PATHS = {
  overview: "M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z",
  requests: "M4 5h16v14H4zM4 14h5l1.5 2h3L15 14h5",
  connections: "M9 15l6-6M10.5 6.5l1-1a4 4 0 015.7 5.7l-1.7 1.7M13.5 17.5l-1 1a4 4 0 01-5.7-5.7l1.7-1.7",
  organisations: "M4 20V5h10v15M14 10h6v10M3 20h18M7 8h4M7 12h4M7 16h4",
  import: "M12 4v11M7 10l5 5 5-5M4 19h16",
  sectors: "M4 11V4h7l9 9-7 7-9-9zM8.5 8.5h.01",
  announce: "M4 10v4h4l9 5V5l-9 5H4zM8 14v5h3v-3.5M20 10v4",
  subscribers: "M4 6h16v12H4zM4 7l8 6 8-6",
  search: "M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4",
  reports: "M4 20h16M7 20v-7M12 20V6M17 20v-10",
  activity: "M3 12h4l3-7 4 14 3-7h4",
  status: "M12 4a8 8 0 100 16 8 8 0 000-16zM8.5 12.5l2.5 2.5 4.5-5.5",
  staff: "M9 5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM3 20c.5-3.5 3-5.5 6-5.5s5.500 2 6 5.500M16 6a3 3 0 010 6M17.500 15c2 .7 3.200 2.400 3.500 5",
  security: "M12 3l7 3v5c0 5-3 8.500-7 10-4-1.500-7-5-7-10V6zM9 12l2 2 4-4",
  charity: "M12 20s-8-4.6-8-10.5A4.3 4.3 0 0112 7a4.3 4.3 0 018 2.5C20 15.4 12 20 12 20z",
  company: "M4 8h16v12H4zM9 8V5h6v3M4 13h16",
  clock: "M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2",
  alert: "M12 4l9 16H3zM12 10v4M12 17h.01",
  trash: "M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13",
  arrow: "M5 12h14M13 6l6 6-6 6",
  bell: "M6 16v-5a6 6 0 1112 0v5l2 2H4zM10 20a2 2 0 004 0",
  help: "M12 4a8 8 0 100 16 8 8 0 000-16zM9.500 9.500a2.500 2.500 0 115 0c0 1.500-2.500 2-2.500 3.500M12 17h.01",
  account: "M12 4a4 4 0 100 8 4 4 0 000-8zM4 20c.7-4 4-6 8-6s7.300 2 8 6",
  signout: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9",
  directory: "M4 5h16v4H4zM4 11h16v4H4zM4 17h16v3H4z",
} as const;

export type IconName = keyof typeof PATHS;

export default function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg className="pt-ico" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
