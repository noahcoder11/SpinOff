import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { computeHotScore, getCurrentUser } from "@/lib/auth";
import { getRuntime, isActiveRuntime } from "@/lib/runtimes/registry";

const createProgramSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  environment: z.string().default("pjs"),
  code: z.string().min(1).max(200000),
  width: z.number().int().min(200).max(1200).optional(),
  height: z.number().int().min(200).max(1200).optional(),
  tags: z.string().max(120).optional(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sort = searchParams.get("sort") || "hot";
  const env = searchParams.get("env") || "all";
  const q = (searchParams.get("q") || "").trim();
  const official = searchParams.get("official") === "true";

  const where: Record<string, unknown> = {};
  if (env !== "all") where.environment = env;
  if (official) where.isOfficial = true;
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { description: { contains: q } },
      { tags: { contains: q } },
    ];
  }

  const orderBy =
    sort === "top"
      ? [{ voteCount: "desc" as const }]
      : sort === "recent"
      ? [{ createdAt: "desc" as const }]
      : [{ hotScore: "desc" as const }, { voteCount: "desc" as const }];

  const programs = await prisma.program.findMany({
    where,
    orderBy,
    take: 48,
    include: {
      author: {
        select: {
          id: true,
          username: true,
          displayName: true,
          avatarColor: true,
          avatarEmoji: true,
          isImported: true,
        },
      },
      origin: {
        select: { id: true, title: true },
      },
      _count: { select: { comments: true, spinoffs: true } },
    },
  });

  return NextResponse.json({ programs });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to save programs." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createProgramSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid program data" },
        { status: 400 }
      );
    }

    const env = isActiveRuntime(parsed.data.environment)
      ? parsed.data.environment
      : "pjs";
    const rt = getRuntime(env);
    const now = new Date();

    const program = await prisma.program.create({
      data: {
        title: parsed.data.title.trim(),
        description: parsed.data.description?.trim() || "",
        environment: env,
        code: parsed.data.code,
        width: parsed.data.width ?? rt.defaultWidth,
        height: parsed.data.height ?? rt.defaultHeight,
        tags: parsed.data.tags?.trim() || "",
        authorId: user.id,
        voteCount: 1,
        hotScore: computeHotScore(1, 0, now),
      },
    });

    await prisma.vote.create({
      data: { userId: user.id, programId: program.id },
    });

    return NextResponse.json({ program }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to create program" }, { status: 500 });
  }
}
