import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const replySchema = z.object({
  body: z.string().min(1).max(3000),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to reply." }, { status: 401 });
  }

  const { id } = await context.params;
  const post = await prisma.discussionPost.findUnique({ where: { id } });
  if (!post) {
    return NextResponse.json({ error: "Discussion not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = replySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Reply cannot be empty" }, { status: 400 });
  }

  const reply = await prisma.discussionReply.create({
    data: {
      postId: id,
      authorId: user.id,
      body: parsed.data.body.trim(),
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
    },
  });

  return NextResponse.json({ reply }, { status: 201 });
}
