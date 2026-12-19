"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Archive,
  CheckCircle2,
  XCircle,
  Loader2,
  ExternalLink,
  Terminal,
} from "lucide-react";

interface ImportResultItem {
  input: string;
  ok: boolean;
  program?: {
    id: string;
    kaId: string | null;
    title: string;
    environment: string;
    author: { username: string; displayName: string };
  };
  error?: string;
}

export default function ImportPage() {
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [results, setResults] = useState<ImportResultItem[]>([]);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const inputs = text
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    if (inputs.length === 0) {
      setError("Paste at least one Khan Academy program URL or numeric ID.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/import-ka-program", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inputs }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Import failed");
      } else {
        setResults(data.results || []);
      }
    } catch {
      setError("Network error while importing from Khan Academy.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#0f1c2e] to-[#121629] p-7 sm:p-9 space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300">
          <Archive className="h-4 w-4" />
          Preserve Your Khan Academy Programs
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
          Import From Khan Academy
        </h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
          Paste any Khan Academy Computer Programming URL or numeric program ID
          (up to 10 at a time). SpinOff will fetch the live source code,
          thumbnail, votes, and creator profile directly from KA&apos;s API and
          archive it permanently here.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-800 bg-[#0f1626] p-6 space-y-4"
      >
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            KA Program URLs or IDs (one per line, up to 10)
          </label>
          <textarea
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`https://www.khanacademy.org/computer-programming/mini-putt/4940595367510016\n6390242054356992`}
            className="w-full rounded-xl bg-slate-900 border border-slate-700/80 px-4 py-3 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
          />
        </div>

        {error && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs px-4 py-2.5">
            {error}
          </div>
        )}

        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-slate-500">
            Supports PJS, HTML/CSS/JS Webpages, and SQL programs.
          </span>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-sm px-5 py-2.5 transition-colors cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Importing...
              </>
            ) : (
              <>
                <Archive className="h-4 w-4" />
                Import Programs
              </>
            )}
          </button>
        </div>
      </form>

      {results.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-[#0f1626] p-5 space-y-3">
          <h2 className="text-sm font-bold text-white">Import Results</h2>
          <div className="space-y-2">
            {results.map((r, i) => (
              <div
                key={i}
                className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-xs ${
                  r.ok
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
                    : "bg-rose-500/10 border-rose-500/30 text-rose-300"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {r.ok ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-400 shrink-0" />
                  )}
                  <div className="truncate">
                    {r.ok && r.program ? (
                      <>
                        <strong className="text-white">{r.program.title}</strong>{" "}
                        <span className="text-slate-400">
                          by {r.program.author.displayName}
                        </span>
                      </>
                    ) : (
                      <span>
                        {r.input}: {r.error}
                      </span>
                    )}
                  </div>
                </div>
                {r.ok && r.program && (
                  <Link
                    href={`/p/${r.program.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-emerald-300 hover:text-emerald-200 shrink-0"
                  >
                    Open
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bulk Archive Crawler Info */}
      <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Terminal className="h-4 w-4 text-sky-400" />
          Bulk Archive Crawler (For Preserving Thousands of KA Programs)
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          To crawl and back up KA&apos;s entire Hotlist, Top, and Recent lists
          resumable across sessions, run the included crawler from the GitHub
          repo:
        </p>
        <pre className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-xs font-mono text-emerald-300 overflow-x-auto">
{`# Crawl & save a resumable local JSONL backup (safe for 100k+ programs)
npx tsx scripts/crawl-ka-archive.ts --sorts=TOP,HOT,RECENT --pages=500 --out=ka-archive.jsonl

# Or stream batches directly into your live SpinOff deployment
npx tsx scripts/crawl-ka-archive.ts --target=https://spinoff-five.vercel.app/api/admin/import-ka --pages=100`}
        </pre>
      </div>
    </div>
  );
}
