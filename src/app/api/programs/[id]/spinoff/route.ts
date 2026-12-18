import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeHotScore, getCurrentUser } from "@/lib/auth";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to create a Spin-off." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const origin = await prisma.program.findUnique({ where: { id } });
  if (!origin) {
    return NextResponse.json({ error: "Original program not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const title =
    typeof body.title === "string" && body.title.trim()
      ? body.title.trim().slice(0, 100)
      : `Spin-off of "${origin.title}"`.slice(0, 100);
  const code = typeof body.code === "string" ? body.code : origin.code;
  const now = new Date();

  const spinoff = await prisma.program.create({
    data: {
      title,
      description: `Spin-off of ${origin.title}`,
      environment: origin.environment,
      code,
      width: origin.width,
      height: origin.height,
      tags: origin.tags,
      authorId: user.id,
      originId: origin.id,
      voteCount: 1,
      hotScore: computeHotScore(1, 0, now),
    },
  });

  await prisma.vote.create({
    data: { userId: user.id, programId: spinoff.id },
  });

  const newSpinoffCount = origin.spinoffCount + 1;
  await prisma.program.update({
    where: { id: origin.id },
    data: {
      spinoffCount: newSpinoffCount,
      hotScore: computeHotScore(origin.voteCount, newSpinoffCount, origin.createdAt),
    },
  });

  return NextResponse.json({ program: spinoff }, { status: 201 });
}
