import { NextResponse } from "next/server";
import { importKaHotlistBatch } from "@/lib/ka-api";
import { prisma } from "@/lib/prisma";

export const maxDuration = 60;

export async function POST(req: Request) {
  const secret =
    process.env.SPINOFF_SESSION_SECRET || "spinoff-dev-secret-change-in-production";
  const authHeader = req.headers.get("authorization") || "";
  if (authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const sort: "HOT" | "TOP" | "RECENT" =
      body.sort === "TOP" || body.sort === "RECENT" ? body.sort : "HOT";
    const cursor: string | null = typeof body.cursor === "string" ? body.cursor : null;
    const itemsPerPage = Math.min(40, Math.max(5, Number(body.itemsPerPage) || 25));

    const result = await importKaHotlistBatch({
      sort,
      cursor,
      itemsPerPage,
      concurrency: 6,
    });

    const [totalUsers, totalPrograms] = await Promise.all([
      prisma.user.count(),
      prisma.program.count(),
    ]);

    return NextResponse.json({
      ...result,
      totalUsers,
      totalPrograms,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
