"use client";

import { useEffect, useRef, useState } from "react";
import { Flame, Trophy, Clock, Search, Loader2, X } from "lucide-react";
import { ACTIVE_RUNTIMES } from "@/lib/runtimes/registry";
import { ProgramCard, type ProgramCardItem } from "./ProgramCard";

export function BrowseClient({
  initialPrograms,
  initialTotal,
}: {
  initialPrograms: ProgramCardItem[];
  initialTotal: number;
}) {
  const [programs, setPrograms] = useState<ProgramCardItem[]>(initialPrograms);
  const [total, setTotal] = useState(initialTotal);
  const [sort, setSort] = useState<"hot" | "top" | "recent">("hot");
  const [env, setEnv] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setFetchError("");
      try {
        const params = new URLSearchParams({
          sort,
          env,
          q: query.trim(),
          limit: "36",
          offset: "0",
        });
        const res = await fetch(`/api/programs?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Search failed (${res.status})`);
        const data = await res.json();
        if (Array.isArray(data.programs)) {
          setPrograms(data.programs);
          setTotal(data.total ?? data.programs.length);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setFetchError("Search temporarily failed — please try again.");
        }
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [sort, env, query]);

  async function handleLoadMore() {
    setLoadingMore(true);
    try {
      const params = new URLSearchParams({
        sort,
        env,
        q: query.trim(),
        limit: "36",
        offset: String(programs.length),
      });
      const res = await fetch(`/api/programs?${params.toString()}`);
      const data = await res.json();
      if (Array.isArray(data.programs)) {
        setPrograms((prev) => [...prev, ...data.programs]);
        setTotal(data.total ?? total);
      }
    } finally {
      setLoadingMore(false);
    }
  }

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
        <div className="relative w-full md:w-80">
          <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles, creators, tags, or KA ID..."
            className="w-full rounded-xl bg-slate-900 border border-slate-800 pl-9 pr-8 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {fetchError && (
        <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs px-4 py-2.5">
          {fetchError}
        </div>
      )}

      {/* Results Info */}
      <div className="flex items-center justify-between text-xs text-slate-400 px-1">
        <span>
          Showing <strong className="text-slate-200">{programs.length}</strong> of{" "}
          <strong className="text-slate-200">{total.toLocaleString()}</strong> programs
        </span>
        {loading && (
          <span className="inline-flex items-center gap-1.5 text-emerald-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Updating...
          </span>
        )}
      </div>

      {/* Program Grid */}
      {programs.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0f1626] p-12 text-center text-slate-400">
          No programs match your filter yet. Try clearing the search or create a
          new one!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {programs.map((program) => (
            <ProgramCard key={program.id} program={program} />
          ))}
        </div>
      )}

      {/* Load More */}
      {programs.length < total && (
        <div className="flex justify-center pt-4">
          <button
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100 font-semibold text-sm px-6 py-3 transition-colors cursor-pointer disabled:opacity-60"
          >
            {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
            Load More Programs ({(total - programs.length).toLocaleString()} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
