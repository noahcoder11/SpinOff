import Link from "next/link";
import { ArrowUp, GitFork, MessageCircle, Archive, Sparkles } from "lucide-react";
import { getRuntime } from "@/lib/runtimes/registry";

export interface ProgramCardItem {
  id: string;
  kaId?: string | null;
  title: string;
  description: string;
  environment: string;
  thumbnailData?: string | null;
  voteCount: number;
  spinoffCount: number;
  tags: string;
  isOfficial?: boolean;
  createdAt: string | Date;
  author: {
    username: string;
    displayName: string;
    avatarColor: string;
    avatarEmoji: string;
    isImported?: boolean;
  };
  origin?: { id: string; title: string } | null;
  _count?: { comments: number; spinoffs: number };
}

export function ProgramCard({ program }: { program: ProgramCardItem }) {
  const rt = getRuntime(program.environment);
  const tagList = program.tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 3);

  return (
    <div className="group rounded-2xl border border-slate-800/90 bg-[#0f1626] hover:border-slate-600/80 transition-all duration-200 overflow-hidden flex flex-col shadow-lg shadow-black/20 hover:-translate-y-0.5">
      {/* Visual header / preview banner */}
      <Link
        href={`/p/${program.id}`}
        className="relative h-40 px-5 py-4 flex flex-col justify-between overflow-hidden"
        style={{
          background: `radial-gradient(circle at 85% 20%, ${rt.accentHex}33, transparent 55%), linear-gradient(135deg, #0b1120 0%, #151f36 100%)`,
        }}
      >
        {program.thumbnailData && (
          <>
            <img
              src={program.thumbnailData}
              alt={program.title}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:opacity-75 group-hover:scale-105 transition-all duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090d16] via-[#090d16]/55 to-transparent" />
          </>
        )}
        <div className="flex items-center justify-between gap-2 z-10">
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${rt.badgeColor}`}
          >
            {rt.shortName}
          </span>
          <div className="flex items-center gap-1.5">
            {program.isOfficial && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                <Sparkles className="h-2.5 w-2.5" />
                Lesson
              </span>
            )}
            {program.kaId && (
              <span
                title={`Imported from Khan Academy #${program.kaId}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-800/90 text-slate-300 border border-slate-700"
              >
                <Archive className="h-2.5 w-2.5 text-emerald-400" />
                KA Archive
              </span>
            )}
          </div>
        </div>

        <div className="z-10">
          <h3 className="font-bold text-base text-white group-hover:text-emerald-300 transition-colors line-clamp-1">
            {program.title}
          </h3>
          {program.origin && (
            <p className="text-[11px] text-sky-300/90 flex items-center gap-1 mt-0.5 line-clamp-1">
              <GitFork className="h-3 w-3 shrink-0" />
              Spin-off of {program.origin.title}
            </p>
          )}
        </div>
      </Link>

      {/* Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
            {program.description || "Interactive program created on SpinOff."}
          </p>
          {tagList.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {tagList.map((tag) => (
                <span
                  key={tag}
                  className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800/80 text-slate-400 border border-slate-800"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Footer: Author + Stats */}
        <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2 text-xs">
          <Link
            href={`/u/${program.author.username}`}
            className="flex items-center gap-2 min-w-0 hover:text-white text-slate-300 transition-colors"
          >
            <span
              className="h-6 w-6 rounded-full flex items-center justify-center text-xs shrink-0"
              style={{ backgroundColor: program.author.avatarColor }}
            >
              {program.author.avatarEmoji}
            </span>
            <span className="truncate font-medium">
              {program.author.displayName}
            </span>
          </Link>

          <div className="flex items-center gap-3 text-slate-400 shrink-0">
            <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
              <ArrowUp className="h-3.5 w-3.5" />
              {program.voteCount}
            </span>
            <span className="inline-flex items-center gap-1">
              <GitFork className="h-3.5 w-3.5" />
              {program.spinoffCount}
            </span>
            {program._count && (
              <span className="inline-flex items-center gap-1">
                <MessageCircle className="h-3.5 w-3.5" />
                {program._count.comments}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
