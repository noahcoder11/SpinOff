"use client";

import { useMemo, useState } from "react";
import { Flame, Trophy, Clock, Search } from "lucide-react";
import { ACTIVE_RUNTIMES } from "@/lib/runtimes/registry";
import { ProgramCard, type ProgramCardItem } from "./ProgramCard";

export function BrowseClient({
  initialPrograms,
}: {
  initialPrograms: ProgramCardItem[];
}) {
  const [sort, setSort] = useState<"hot" | "top" | "recent">("hot");
  const [env, setEnv] = useState<string>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = initialPrograms.filter((p) => {
      if (env !== "all" && p.environment !== env) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tags.toLowerCase().includes(q) ||
        p.author.displayName.toLowerCase().includes(q) ||
        p.author.username.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sort === "top") return b.voteCount - a.voteCount;
      if (sort === "recent") {
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      // Hotlist weighted score
      const scoreA = a.voteCount + a.spinoffCount * 3;
      const scoreB = b.voteCount + b.spinoffCount * 3;
      return scoreB - scoreA;
    });
  }, [initialPrograms, sort, env, query]);

  return (
    <div className="space-y-6">
      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#0f1626] p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Sort Tabs */}
          <div className="inline-flex rounded-xl bg-slate-900 border border-slate-800 p-1">
            {[
              { id: "hot" as const, label: "Hotlist", icon: Flame },
              { id: "top" as const, label: "Top", icon: Trophy },
              { id: "recent" as const, label: "Recent", icon: Clock },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = sort === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSort(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Environment Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setEnv("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                env === "all"
                  ? "bg-slate-800 text-white border-slate-600"
                  : "bg-slate-900/50 text-slate-400 border-slate-800 hover:text-slate-200"
              }`}
            >
              All
            </button>
            {ACTIVE_RUNTIMES.map((rt) => (
              <button
                key={rt.id}
                onClick={() => setEnv(rt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  env === rt.id
                    ? rt.badgeColor
                    : "bg-slate-900/50 text-slate-400 border-slate-800 hover:text-slate-200"
                }`}
              >
                {rt.shortName}
              </button>
            ))}
          </div>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search programs, tags, creators..."
            className="w-full rounded-xl bg-slate-900 border border-slate-800 pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Program Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0f1626] p-12 text-center text-slate-400">
          No programs match your filter yet. Try clearing the search or create a
          new one!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((program) => (
            <ProgramCard key={program.id} program={program} />
          ))}
        </div>
      )}
    </div>
  );
}
