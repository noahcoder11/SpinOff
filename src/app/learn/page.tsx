import Link from "next/link";
import { ArrowRight, BookOpen, Code2, Layers, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ALL_RUNTIMES } from "@/lib/runtimes/registry";
import { ProgramCard } from "@/components/ProgramCard";

export const dynamic = "force-dynamic";

export default async function LearnPage() {
  const lessons = await prisma.program.findMany({
    where: {
      OR: [{ isOfficial: true }, { tags: { contains: "tutorial" } }],
    },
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
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <div className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#0f1c2e] to-[#13172b] p-8 space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-300">
          <BookOpen className="h-4 w-4" />
          Learn by Spinning Off
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
          Interactive Tracks &amp; Sandbox Environments
        </h1>
        <p className="text-slate-300 max-w-2xl text-sm sm:text-base">
          Just like classic Khan Academy Computing, every lesson on SpinOff is a
          live program you can edit, break, remix, and ask questions about.
        </p>
      </div>

      {/* Environments & Extensibility Roadmap */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Layers className="h-5 w-5 text-emerald-400" />
            Supported &amp; Upcoming Environments
          </h2>
          <span className="text-xs text-slate-400">
            Extensible plugin registry in <code>src/lib/runtimes/</code>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ALL_RUNTIMES.map((rt) => {
            const active = rt.status === "active";
            return (
              <div
                key={rt.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${
                  active
                    ? "border-slate-800 bg-[#0f1626]"
                    : "border-slate-800/60 bg-[#0b101b] opacity-75"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${rt.badgeColor}`}
                    >
                      {rt.shortName}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {active ? "Live Now" : "Plug-in Ready"}
                    </span>
                  </div>
                  <h3 className="font-bold text-white text-base">{rt.name}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {rt.tagline}
                  </p>
                </div>

                {active ? (
                  <Link
                    href={`/new?env=${rt.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    Open {rt.shortName} Playground
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <Sparkles className="h-3.5 w-3.5" />
                    Ready to add as a runtime plugin
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Interactive Lessons */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">
          Starter Lessons &amp; Community Tutorials
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {lessons.map((p) => (
            <ProgramCard
              key={p.id}
              program={{ ...p, createdAt: p.createdAt.toISOString() }}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
