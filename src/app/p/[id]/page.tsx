import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ProgramWorkspace } from "@/components/ProgramWorkspace";

export const dynamic = "force-dynamic";

export default async function ProgramDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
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
          author: {
            select: { username: true, displayName: true, avatarEmoji: true },
          },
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

  if (!program) notFound();

  let hasVoted = false;
  if (user) {
    const v = await prisma.vote.findUnique({
      where: { userId_programId: { userId: user.id, programId: program.id } },
    });
    hasVoted = Boolean(v);
  }

  return (
    <ProgramWorkspace
      mode="view"
      currentUserId={user?.id ?? null}
      initialHasVoted={hasVoted}
      initialProgram={{
        id: program.id,
        kaId: program.kaId,
        title: program.title,
        description: program.description,
        environment: program.environment,
        code: program.code,
        width: program.width,
        height: program.height,
        tags: program.tags,
        voteCount: program.voteCount,
        spinoffCount: program.spinoffCount,
        author: program.author,
        origin: program.origin,
        spinoffs: program.spinoffs,
        comments: program.comments.map((c) => ({
          ...c,
          createdAt: c.createdAt.toISOString(),
          replies: c.replies.map((r) => ({
            ...r,
            createdAt: r.createdAt.toISOString(),
          })),
        })),
      }}
    />
  );
}
