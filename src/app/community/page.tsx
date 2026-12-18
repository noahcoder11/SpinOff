import { prisma } from "@/lib/prisma";
import { CommunityClient } from "@/components/CommunityClient";

export const dynamic = "force-dynamic";

export default async function CommunityPage() {
  const posts = await prisma.discussionPost.findMany({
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

  const serialized = posts.map((p) => ({
    ...p,
    createdAt: p.createdAt.toISOString(),
    replies: p.replies.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
  }));

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Community Lounge</h1>
        <p className="text-sm text-slate-400 mt-1">
          Talk with fellow KA programmers, host game jams, share tutorials, and
          help each other debug.
        </p>
      </div>

      <CommunityClient initialPosts={serialized} />
    </div>
  );
}
