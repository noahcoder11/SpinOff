import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const postSchema = z.object({
  category: z.enum(["SHOWCASE", "HELP", "COLLAB", "TUTORIAL", "GENERAL"]).default("GENERAL"),
  title: z.string().min(3).max(140),
  body: z.string().min(5).max(5000),
  programId: z.string().optional().nullable(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || "ALL";

  const posts = await prisma.discussionPost.findMany({
    where: category === "ALL" ? {} : { category },
    orderBy: [{ createdAt: "desc" }],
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
      program: { select: { id: true, title: true, environment: true } },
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
  });

  return NextResponse.json({ posts });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to start a discussion." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid post" },
      { status: 400 }
    );
  }

  const post = await prisma.discussionPost.create({
    data: {
      category: parsed.data.category,
      title: parsed.data.title.trim(),
      body: parsed.data.body.trim(),
      programId: parsed.data.programId || null,
      authorId: user.id,
      upvotes: 1,
    },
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
      program: { select: { id: true, title: true, environment: true } },
      replies: true,
    },
  });

  return NextResponse.json({ post }, { status: 201 });
}
