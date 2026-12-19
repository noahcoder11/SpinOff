import Link from "next/link";
import { Archive, Code2, GitFork, Users, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { BrowseClient } from "@/components/BrowseClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [programs, userCount, programCount, spinoffCount] = await Promise.all([
    prisma.program.findMany({
      orderBy: [{ hotScore: "desc" }, { voteCount: "desc" }],
      take: 36,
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
    }),
    prisma.user.count(),
    prisma.program.count(),
    prisma.program.aggregate({ _sum: { spinoffCount: true } }),
  ]);

  const serialized = programs.map((p) => ({
    ...p,
    createdAt: p.createdAt.toISOString(),
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Hero Banner */}
      <section className="relative rounded-3xl border border-slate-800/90 bg-gradient-to-br from-[#0f1c2e] via-[#0c1424] to-[#121629] p-7 sm:p-10 overflow-hidden shadow-2xl">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -left-24 -bottom-24 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <Archive className="h-3.5 w-3.5" />
              Preserving the Khan Academy Computer Programming Community
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.12]">
              Build, Spin Off & Learn{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-sky-400">
                Together.
              </span>
            </h1>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              SpinOff is the open-source home for KA coders — complete with live
              Processing.js, HTML/CSS/JS, and SQL sandboxes, imported creator
              profiles, Spin-off trees, Tips &amp; Thanks, and Help Requests.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/new"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm px-5 py-3 transition-colors shadow-lg shadow-emerald-500/20"
              >
                <Code2 className="h-4 w-4" />
                Start Coding
              </Link>
              <Link
                href="/community"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-100 font-semibold text-sm px-5 py-3 transition-colors"
              >
                <Sparkles className="h-4 w-4 text-sky-400" />
                Join the Community
              </Link>
            </div>
          </div>

          {/* Live Community Stats */}
          <div className="grid grid-cols-3 lg:grid-cols-1 gap-3 shrink-0 lg:w-56">
            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                <Code2 className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xl font-bold text-white">{programCount}</div>
                <div className="text-[11px] text-slate-400">Live Programs</div>
              </div>
            </div>
            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xl font-bold text-white">{userCount}</div>
                <div className="text-[11px] text-slate-400">KA Creators</div>
              </div>
            </div>
            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
                <GitFork className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xl font-bold text-white">
                  {spinoffCount._sum.spinoffCount ?? 0}
                </div>
                <div className="text-[11px] text-slate-400">Total Spin-offs</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Hotlist & Browse Grid */}
      <BrowseClient initialPrograms={serialized} initialTotal={programCount} />
    </div>
  );
}
