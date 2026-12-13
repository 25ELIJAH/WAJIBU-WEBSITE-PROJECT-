import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/portal/session";
import { db } from "@/lib/portal/db";
import { toCsv } from "@/lib/portal/csv-out";

export const dynamic = "force-dynamic";

/** Newsletter subscribers as a spreadsheet, for WAJIBU administrators only. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return new NextResponse("Forbidden", { status: 403 });
  const rows = await db.subscriber.findMany({ orderBy: { createdAt: "asc" } });
  const csv = toCsv([["Email", "Signed up on page", "Date"], ...rows.map((r) => [r.email, r.page, r.createdAt.toISOString()])]);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="wajibu-subscribers.csv"',
      "Cache-Control": "no-store",
    },
  });
}
