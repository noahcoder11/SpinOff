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
  const limit = Math.min(60, Math.max(1, Number(searchParams.get("limit")) || 36));
  const offset = Math.max(0, Number(searchParams.get("offset")) || 0);

  const where: Record<string, unknown> = {};
  if (env !== "all") where.environment = env;
  if (official) where.isOfficial = true;
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { tags: { contains: q, mode: "insensitive" } },
      { kaId: { contains: q } },
      { author: { displayName: { contains: q, mode: "insensitive" } } },
      { author: { username: { contains: q, mode: "insensitive" } } },
      { author: { kaUsername: { contains: q, mode: "insensitive" } } },
    ];
  }

  const orderBy =
    sort === "top"
      ? [{ voteCount: "desc" as const }]
      : sort === "recent"
      ? [{ createdAt: "desc" as const }]
      : [{ hotScore: "desc" as const }, { voteCount: "desc" as const }];

  const [programs, total] = await Promise.all([
    prisma.program.findMany({
      where,
      orderBy,
      skip: offset,
      take: limit,
      select: {
        id: true,
        kaId: true,
        title: true,
        description: true,
        environment: true,
        thumbnailData: true,
        voteCount: true,
        spinoffCount: true,
        tags: true,
        isOfficial: true,
        createdAt: true,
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
    }),
    prisma.program.count({ where }),
  ]);

  return NextResponse.json({ programs, total, hasMore: offset + programs.length < total });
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
