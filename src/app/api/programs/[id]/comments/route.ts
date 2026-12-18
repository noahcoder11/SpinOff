import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const commentSchema = z.object({
  body: z.string().min(1).max(2000),
  kind: z.enum(["TIP_THANKS", "QUESTION", "HELP_REQUEST", "REPLY"]).default("TIP_THANKS"),
  parentId: z.string().optional().nullable(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to post." }, { status: 401 });
  }

  const { id } = await context.params;
  const program = await prisma.program.findUnique({ where: { id } });
  if (!program) {
    return NextResponse.json({ error: "Program not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = commentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid comment" },
      { status: 400 }
    );
  }

  const comment = await prisma.comment.create({
    data: {
      body: parsed.data.body.trim(),
      kind: parsed.data.parentId ? "REPLY" : parsed.data.kind,
      parentId: parsed.data.parentId || null,
      programId: id,
      authorId: user.id,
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
      replies: true,
    },
  });

  return NextResponse.json({ comment }, { status: 201 });
}
