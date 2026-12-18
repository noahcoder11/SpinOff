import { notFound } from "next/navigation";
import { Archive, Award, Code2, GitFork, ArrowUp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ProgramCard } from "@/components/ProgramCard";
import { FollowButton } from "@/components/FollowButton";

export const dynamic = "force-dynamic";

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const me = await getCurrentUser();

  const profile = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
    include: {
      programs: {
        orderBy: { voteCount: "desc" },
        include: {
          author: {
            select: {
              username: true,
              displayName: true,
              avatarColor: true,
              avatarEmoji: true,
              isImported: true,
            },
          },
          origin: { select: { id: true, title: true } },
          _count: { select: { comments: true, spinoffs: true } },
        },
      },
      _count: { select: { followers: true, following: true, programs: true } },
    },
  });

  if (!profile) notFound();

  let isFollowing = false;
  if (me && me.id !== profile.id) {
    const f = await prisma.follow.findUnique({
      where: {
        followerId_followingId: { followerId: me.id, followingId: profile.id },
      },
    });
    isFollowing = Boolean(f);
  }

  const totalVotes = profile.programs.reduce((acc, p) => acc + p.voteCount, 0);
  const totalSpinoffs = profile.programs.reduce(
    (acc, p) => acc + p.spinoffCount,
    0
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="rounded-3xl border border-slate-800 bg-[#0f1626] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-5">
          <div
            className="h-20 w-20 rounded-2xl flex items-center justify-center text-4xl shrink-0 shadow-lg"
            style={{ backgroundColor: profile.avatarColor }}
          >
            {profile.avatarEmoji}
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                {profile.displayName}
              </h1>
              <span className="text-sm text-slate-400">@{profile.username}</span>
              {profile.isImported && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  <Archive className="h-3 w-3" />
                  KA Imported
                </span>
              )}
              {profile.isImported && !profile.isClaimed && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  Unclaimed Profile
                </span>
              )}
            </div>

            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              {profile.bio || "Creator on SpinOff."}
            </p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
              <span className="inline-flex items-center gap-1">
                <Code2 className="h-3.5 w-3.5 text-sky-400" />
                <strong className="text-slate-200">{profile._count.programs}</strong>{" "}
                Programs
              </span>
              <span className="inline-flex items-center gap-1">
                <ArrowUp className="h-3.5 w-3.5 text-emerald-400" />
                <strong className="text-slate-200">{totalVotes}</strong> Votes
              </span>
              <span className="inline-flex items-center gap-1">
                <GitFork className="h-3.5 w-3.5 text-amber-400" />
                <strong className="text-slate-200">{totalSpinoffs}</strong>{" "}
                Spin-offs
              </span>
              {profile.kaPoints > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Award className="h-3.5 w-3.5 text-indigo-400" />
                  <strong className="text-slate-200">
                    {profile.kaPoints.toLocaleString()}
                  </strong>{" "}
                  KA Energy Points
                </span>
              )}
            </div>
          </div>
        </div>

        {me?.id !== profile.id && (
          <FollowButton
            username={profile.username}
            initialFollowing={isFollowing}
            initialCount={profile._count.followers}
          />
        )}
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold text-white">
          Programs by {profile.displayName}
        </h2>
        {profile.programs.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-[#0f1626] p-10 text-center text-slate-400 text-sm">
            No programs published yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {profile.programs.map((p) => (
              <ProgramCard
                key={p.id}
                program={{ ...p, createdAt: p.createdAt.toISOString() }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
