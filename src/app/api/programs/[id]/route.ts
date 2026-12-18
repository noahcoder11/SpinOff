import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const updateSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  code: z.string().min(1).max(200000).optional(),
  tags: z.string().max(120).optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();

  const program = await prisma.program.findUnique({
    where: { id },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          displayName: true,
          avatarColor: true,
          avatarEmoji: true,
          isImported: true,
          isClaimed: true,
          kaid: true,
        },
      },
      origin: {
        select: {
          id: true,
          title: true,
          author: { select: { username: true, displayName: true } },
        },
      },
      spinoffs: {
        take: 12,
        orderBy: { voteCount: "desc" },
        select: {
          id: true,
          title: true,
          environment: true,
          voteCount: true,
          createdAt: true,
          author: { select: { username: true, displayName: true, avatarEmoji: true } },
        },
      },
      comments: {
        where: { parentId: null },
        orderBy: [{ upvotes: "desc" }, { createdAt: "desc" }],
        include: {
          author: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarColor: true,
              avatarEmoji: true,
            },
          },
          replies: {
            orderBy: { createdAt: "asc" },
            include: {
              author: {
                select: {
                  id: true,
                  username: true,
                  displayName: true,
                  avatarColor: true,
                  avatarEmoji: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!program) {
    return NextResponse.json({ error: "Program not found" }, { status: 404 });
  }

  let hasVoted = false;
  if (user) {
    const existingVote = await prisma.vote.findUnique({
      where: { userId_programId: { userId: user.id, programId: program.id } },
    });
    hasVoted = Boolean(existingVote);
  }

  return NextResponse.json({ program, hasVoted });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const existing = await prisma.program.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (existing.authorId !== user.id) {
    return NextResponse.json(
      { error: "Only the author can edit this program. Create a Spin-off instead!" },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const updated = await prisma.program.update({
    where: { id },
    data: {
      ...(parsed.data.title !== undefined ? { title: parsed.data.title.trim() } : {}),
      ...(parsed.data.description !== undefined
        ? { description: parsed.data.description.trim() }
        : {}),
      ...(parsed.data.code !== undefined ? { code: parsed.data.code } : {}),
      ...(parsed.data.tags !== undefined ? { tags: parsed.data.tags.trim() } : {}),
    },
  });

  return NextResponse.json({ program: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const existing = await prisma.program.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (existing.authorId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.program.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
