import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeHotScore, getCurrentUser } from "@/lib/auth";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to vote." }, { status: 401 });
  }

  const { id } = await context.params;
  const program = await prisma.program.findUnique({ where: { id } });
  if (!program) {
    return NextResponse.json({ error: "Program not found" }, { status: 404 });
  }

  const existing = await prisma.vote.findUnique({
    where: { userId_programId: { userId: user.id, programId: id } },
  });

  let voted: boolean;
  let newVoteCount: number;

  if (existing) {
    await prisma.vote.delete({ where: { id: existing.id } });
    voted = false;
    newVoteCount = Math.max(program.importedVotes, program.voteCount - 1);
  } else {
    await prisma.vote.create({ data: { userId: user.id, programId: id } });
    voted = true;
    newVoteCount = program.voteCount + 1;
  }

  await prisma.program.update({
    where: { id },
    data: {
      voteCount: newVoteCount,
      hotScore: computeHotScore(newVoteCount, program.spinoffCount, program.createdAt),
    },
  });

  return NextResponse.json({ voted, voteCount: newVoteCount });
}
