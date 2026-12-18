"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import {
  Play,
  RotateCcw,
  Save,
  GitFork,
  ArrowUp,
  BookOpen,
  Terminal,
  MessageSquare,
  HelpCircle,
  HeartHandshake,
  Archive,
  Send,
  Sparkles,
} from "lucide-react";
import {
  ACTIVE_RUNTIMES,
  ALL_RUNTIMES,
  getRuntime,
} from "@/lib/runtimes/registry";
import { ProgramSandbox, type SandboxLogEntry } from "./ProgramSandbox";

interface CommentAuthor {
  id: string;
  username: string;
  displayName: string;
  avatarColor: string;
  avatarEmoji: string;
}

interface CommentNode {
  id: string;
  kind: string;
  body: string;
  upvotes: number;
  createdAt: string;
  author: CommentAuthor;
  replies: Array<{
    id: string;
    body: string;
    createdAt: string;
    author: CommentAuthor;
  }>;
}

export interface WorkspaceProgram {
  id?: string;
  kaId?: string | null;
  title: string;
  description: string;
  environment: string;
  code: string;
  width: number;
  height: number;
  tags: string;
  voteCount: number;
  spinoffCount: number;
  author?: {
    id: string;
    username: string;
    displayName: string;
    avatarColor: string;
    avatarEmoji: string;
    isImported?: boolean;
    isClaimed?: boolean;
  };
  origin?: {
    id: string;
    title: string;
    author: { username: string; displayName: string };
  } | null;
  spinoffs?: Array<{
    id: string;
    title: string;
    environment: string;
    voteCount: number;
    author: { username: string; displayName: string; avatarEmoji: string };
  }>;
  comments?: CommentNode[];
}

interface ProgramWorkspaceProps {
  mode: "new" | "view";
  initialProgram: WorkspaceProgram;
  currentUserId: string | null;
  initialHasVoted?: boolean;
}

export function ProgramWorkspace({
  mode,
  initialProgram,
  currentUserId,
  initialHasVoted = false,
}: ProgramWorkspaceProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialProgram.title);
  const [description, setDescription] = useState(initialProgram.description);
  const [environment, setEnvironment] = useState(initialProgram.environment);
  const [code, setCode] = useState(initialProgram.code);
  const [tags, setTags] = useState(initialProgram.tags);
  const [runKey, setRunKey] = useState(0);
  const [logs, setLogs] = useState<SandboxLogEntry[]>([]);
  const [showDocs, setShowDocs] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [saving, setSaving] = useState(false);

  // Social state
  const [hasVoted, setHasVoted] = useState(initialHasVoted);
  const [voteCount, setVoteCount] = useState(initialProgram.voteCount);
  const [spinoffCount, setSpinoffCount] = useState(initialProgram.spinoffCount);
  const [comments, setComments] = useState<CommentNode[]>(
    initialProgram.comments || []
  );
  const [activeTab, setActiveTab] = useState<
    "TIP_THANKS" | "QUESTION" | "HELP_REQUEST" | "SPINOFFS"
  >("TIP_THANKS");
  const [newComment, setNewComment] = useState("");
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const rt = getRuntime(environment);
  const isAuthor =
    mode === "new" ||
    (Boolean(currentUserId) && initialProgram.author?.id === currentUserId);

  const handleLog = useCallback((entry: SandboxLogEntry) => {
    setLogs((prev) => [...prev.slice(-30), entry]);
  }, []);

  function handleEnvironmentSwitch(newEnv: string) {
    if (mode !== "new") return;
    const nextRt = getRuntime(newEnv);
    setEnvironment(newEnv);
    setCode(nextRt.starterCode);
    setLogs([]);
    setRunKey((k) => k + 1);
  }

  function handleEditorKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = code.substring(0, start) + "  " + code.substring(end);
      setCode(updated);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  }

  async function handleSave() {
    setSaving(true);
    setStatusMsg("");
    try {
      if (mode === "new") {
        const res = await fetch("/api/programs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title || "Untitled Program",
            description,
            environment,
            code,
            width: rt.defaultWidth,
            height: rt.defaultHeight,
            tags,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setStatusMsg(data.error || "Sign in to save your program.");
        } else {
          router.push(`/p/${data.program.id}`);
        }
      } else if (initialProgram.id) {
        const res = await fetch(`/api/programs/${initialProgram.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, description, code, tags }),
        });
        const data = await res.json();
        if (!res.ok) {
          setStatusMsg(data.error || "Failed to save changes.");
        } else {
          setStatusMsg("Saved!");
          setTimeout(() => setStatusMsg(""), 2500);
        }
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSpinoff() {
    if (!initialProgram.id) return;
    setSaving(true);
    setStatusMsg("");
    try {
      const res = await fetch(`/api/programs/${initialProgram.id}/spinoff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `Spin-off of "${title}"`,
          code,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Sign in to create a Spin-off.");
      } else {
        setSpinoffCount((c) => c + 1);
        router.push(`/p/${data.program.id}`);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleVote() {
    if (!initialProgram.id) return;
    const res = await fetch(`/api/programs/${initialProgram.id}/vote`, {
      method: "POST",
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg(data.error || "Sign in to vote!");
      return;
    }
    setHasVoted(data.voted);
    setVoteCount(data.voteCount);
  }

  async function handlePostComment(e: React.FormEvent) {
    e.preventDefault();
    if (!initialProgram.id || !newComment.trim() || activeTab === "SPINOFFS")
      return;
    const res = await fetch(`/api/programs/${initialProgram.id}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: newComment, kind: activeTab }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg(data.error || "Sign in to post.");
      return;
    }
    setComments((prev) => [data.comment, ...prev]);
    setNewComment("");
  }

  async function handlePostReply(parentId: string) {
    if (!initialProgram.id || !replyText.trim()) return;
    const res = await fetch(`/api/programs/${initialProgram.id}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: replyText, kind: "REPLY", parentId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg(data.error || "Sign in to reply.");
      return;
    }
    setComments((prev) =>
      prev.map((c) =>
        c.id === parentId ? { ...c, replies: [...c.replies, data.comment] } : c
      )
    );
    setReplyText("");
    setReplyTargetId(null);
  }

  const filteredComments = comments.filter((c) => c.kind === activeTab);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div className="space-y-1.5 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${rt.badgeColor}`}
            >
              {rt.name}
            </span>
            {initialProgram.kaId && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-slate-800 text-slate-300 border border-slate-700">
                <Archive className="h-3 w-3 text-emerald-400" />
                KA Archive #{initialProgram.kaId}
              </span>
            )}
            {initialProgram.origin && (
              <Link
                href={`/p/${initialProgram.origin.id}`}
                className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300"
              >
                <GitFork className="h-3.5 w-3.5" />
                Spin-off of &ldquo;{initialProgram.origin.title}&rdquo;
              </Link>
            )}
          </div>

          {isAuthor ? (
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Program Title"
              className="w-full bg-transparent text-2xl sm:text-3xl font-bold text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40 rounded-lg px-1 -ml-1"
            />
          ) : (
            <h1 className="text-2xl sm:text-3xl font-bold text-white truncate">
              {title}
            </h1>
          )}

          {initialProgram.author && (
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <span>by</span>
              <Link
                href={`/u/${initialProgram.author.username}`}
                className="inline-flex items-center gap-1.5 text-slate-200 hover:text-emerald-400 font-medium"
              >
                <span
                  className="h-5 w-5 rounded-full inline-flex items-center justify-center text-[11px]"
                  style={{ backgroundColor: initialProgram.author.avatarColor }}
                >
                  {initialProgram.author.avatarEmoji}
                </span>
                {initialProgram.author.displayName}
              </Link>
              {initialProgram.author.isImported &&
                !initialProgram.author.isClaimed && (
                  <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/25">
                    Unclaimed KA Profile
                  </span>
                )}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {statusMsg && (
            <span className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 text-emerald-300 border border-slate-700">
              {statusMsg}
            </span>
          )}

          {mode === "view" && (
            <button
              onClick={handleVote}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold border transition-colors cursor-pointer ${
                hasVoted
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                  : "bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700"
              }`}
            >
              <ArrowUp className="h-4 w-4" />
              <span>Vote · {voteCount}</span>
            </button>
          )}

          {mode === "view" && (
            <button
              onClick={handleSpinoff}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold px-3.5 py-2 text-sm transition-colors cursor-pointer"
            >
              <GitFork className="h-4 w-4" />
              <span>Spin-off ({spinoffCount})</span>
            </button>
          )}

          {isAuthor && (
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-4 py-2 text-sm transition-colors cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>{mode === "new" ? "Publish Program" : "Save"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Environment Picker (New Program mode) */}
      {mode === "new" && (
        <div className="rounded-xl border border-slate-800 bg-[#0f1626] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Choose Environment (Extensible Runtime Engine)
            </span>
            <span className="text-xs text-slate-500">
              PJS, Webpage & SQL live · More runtimes plug-in ready
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {ALL_RUNTIMES.map((r) => {
              const active = r.id === environment;
              const comingSoon = r.status === "coming-soon";
              return (
                <button
                  key={r.id}
                  type="button"
                  disabled={comingSoon}
                  onClick={() => handleEnvironmentSwitch(r.id)}
                  className={`text-left rounded-xl p-3 border transition-all ${
                    comingSoon
                      ? "border-slate-800/60 bg-slate-900/30 opacity-55 cursor-not-allowed"
                      : active
                      ? "border-emerald-500/60 bg-emerald-500/10 cursor-pointer"
                      : "border-slate-800 bg-slate-900/70 hover:border-slate-600 cursor-pointer"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-semibold text-sm text-white">
                      {r.shortName}
                    </span>
                    {comingSoon && (
                      <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                        Soon
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                    {r.tagline}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Split-pane Editor + Live Sandbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Code Editor */}
        <div className="lg:col-span-6 flex flex-col rounded-2xl border border-slate-800 bg-[#0d1322] overflow-hidden shadow-xl">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-[#0b101d]">
            <div className="flex items-center gap-2 text-xs text-slate-300 font-mono">
              <span>main{rt.fileExtension}</span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-500">
                {code.split("\n").length} lines
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowDocs((s) => !s)}
                className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                  showDocs
                    ? "bg-indigo-500/20 text-indigo-300 border-indigo-500/40"
                    : "bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Docs
              </button>
              <button
                type="button"
                onClick={() => {
                  setLogs([]);
                  setRunKey((k) => k + 1);
                }}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition-colors cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                Run
              </button>
            </div>
          </div>

          {showDocs && rt.docs.length > 0 && (
            <div className="p-3 border-b border-slate-800 bg-slate-900/90 max-h-48 overflow-y-auto space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                {rt.shortName} Quick Reference
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {rt.docs.map((d) => (
                  <div
                    key={d.signature}
                    className="rounded-lg bg-slate-950/80 border border-slate-800 p-2 text-xs"
                  >
                    <code className="text-emerald-300 font-semibold">
                      {d.signature}
                    </code>
                    <p className="text-slate-400 text-[11px] mt-0.5">
                      {d.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={handleEditorKeyDown}
            spellCheck={false}
            className="flex-1 min-h-[440px] w-full resize-none bg-[#0d1322] p-4 font-mono text-[13px] leading-6 text-slate-100 focus:outline-none"
          />

          {/* Console Output */}
          <div className="border-t border-slate-800 bg-[#080c16] px-4 py-2.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
              <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                <Terminal className="h-3.5 w-3.5 text-sky-400" />
                Console
              </span>
              {logs.length > 0 && (
                <button
                  onClick={() => setLogs([])}
                  className="text-slate-500 hover:text-slate-300 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="max-h-24 overflow-y-auto font-mono text-xs space-y-1">
              {logs.length === 0 ? (
                <p className="text-slate-600">
                  Ready — edit code to live-reload. Use println() or console.log().
                </p>
              ) : (
                logs.map((l) => (
                  <div
                    key={l.id}
                    className={
                      l.type === "error" ? "text-rose-400" : "text-emerald-300"
                    }
                  >
                    {l.type === "error" ? "✖ " : "› "}
                    {l.text}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Live Sandbox */}
        <div className="lg:col-span-6 flex flex-col rounded-2xl border border-slate-800 bg-[#0d1322] overflow-hidden shadow-xl">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-[#0b101d]">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-medium">Live Output</span>
              <span className="text-slate-500">
                ({initialProgram.width}×{initialProgram.height})
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setLogs([]);
                setRunKey((k) => k + 1);
              }}
              className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restart
            </button>
          </div>
          <div className="flex-1 p-3 bg-[#090d16]">
            <ProgramSandbox
              environment={environment}
              code={code}
              width={initialProgram.width}
              height={initialProgram.height}
              runKey={runKey}
              onLog={handleLog}
            />
          </div>
        </div>
      </div>

      {/* Description & Tags */}
      <div className="rounded-2xl border border-slate-800 bg-[#0f1626] p-5 space-y-3">
        {isAuthor ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell the community how your program works or how to play!"
                className="w-full rounded-lg bg-slate-900 border border-slate-700/80 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Tags (comma separated)
              </label>
              <input
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="game, physics, art"
                className="w-full rounded-lg bg-slate-900 border border-slate-700/80 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-slate-300 leading-relaxed">
              {description || "No description provided."}
            </p>
            {tags && (
              <div className="flex flex-wrap gap-1.5">
                {tags
                  .split(",")
                  .map((t) => t.trim())
                  .filter(Boolean)
                  .map((t) => (
                    <span
                      key={t}
                      className="text-xs px-2.5 py-0.5 rounded-md bg-slate-800 text-slate-300"
                    >
                      #{t}
                    </span>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Classic KA Social Section: Tips & Thanks, Questions, Help Requests, Spin-offs */}
      {mode === "view" && (
        <div className="rounded-2xl border border-slate-800 bg-[#0f1626] overflow-hidden">
          <div className="flex flex-wrap border-b border-slate-800 bg-[#0b101d] px-2">
            {[
              {
                id: "TIP_THANKS" as const,
                label: "Tips & Thanks",
                icon: MessageSquare,
              },
              {
                id: "QUESTION" as const,
                label: "Questions",
                icon: HelpCircle,
              },
              {
                id: "HELP_REQUEST" as const,
                label: "Help Requests",
                icon: HeartHandshake,
              },
              {
                id: "SPINOFFS" as const,
                label: `Spin-offs (${initialProgram.spinoffs?.length || 0})`,
                icon: GitFork,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                    active
                      ? "border-emerald-400 text-white"
                      : "border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-5">
            {activeTab === "SPINOFFS" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {initialProgram.spinoffs &&
                initialProgram.spinoffs.length > 0 ? (
                  initialProgram.spinoffs.map((sp) => (
                    <Link
                      key={sp.id}
                      href={`/p/${sp.id}`}
                      className="rounded-xl border border-slate-800 bg-slate-900/70 hover:border-emerald-500/50 p-4 transition-colors"
                    >
                      <div className="font-semibold text-white text-sm line-clamp-1">
                        {sp.title}
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-400 mt-2">
                        <span>
                          {sp.author.avatarEmoji} {sp.author.displayName}
                        </span>
                        <span className="text-emerald-400 font-semibold">
                          ▲ {sp.voteCount}
                        </span>
                      </div>
                    </Link>
                  ))
                ) : (
                  <p className="text-sm text-slate-400 col-span-full">
                    No spin-offs yet — click <strong>Spin-off</strong> above to
                    be the first to remix this program!
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-5">
                <form onSubmit={handlePostComment} className="space-y-2.5">
                  <textarea
                    rows={2}
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder={
                      activeTab === "TIP_THANKS"
                        ? "Share encouragement, feedback, or a tip with the author..."
                        : activeTab === "QUESTION"
                        ? "Ask how a part of this code works..."
                        : "Need help debugging or modifying this program? Ask here!"
                    }
                    className="w-full rounded-xl bg-slate-900 border border-slate-700/80 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs px-4 py-2 transition-colors cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Post
                    </button>
                  </div>
                </form>

                <div className="space-y-4">
                  {filteredComments.length === 0 ? (
                    <div className="text-center py-8 text-sm text-slate-500">
                      <Sparkles className="h-5 w-5 mx-auto mb-2 text-slate-600" />
                      No posts in this tab yet. Start the conversation!
                    </div>
                  ) : (
                    filteredComments.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl border border-slate-800/90 bg-slate-900/50 p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <Link
                            href={`/u/${c.author.username}`}
                            className="flex items-center gap-2 font-semibold text-slate-200 hover:text-emerald-400"
                          >
                            <span
                              className="h-6 w-6 rounded-full inline-flex items-center justify-center text-xs"
                              style={{ backgroundColor: c.author.avatarColor }}
                            >
                              {c.author.avatarEmoji}
                            </span>
                            {c.author.displayName}
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              setReplyTargetId(
                                replyTargetId === c.id ? null : c.id
                              )
                            }
                            className="text-sky-400 hover:text-sky-300 cursor-pointer"
                          >
                            Reply
                          </button>
                        </div>
                        <p className="text-sm text-slate-200 whitespace-pre-wrap">
                          {c.body}
                        </p>

                        {c.replies.length > 0 && (
                          <div className="pl-4 border-l-2 border-slate-800 space-y-2.5 pt-1">
                            {c.replies.map((r) => (
                              <div key={r.id} className="text-xs space-y-1">
                                <Link
                                  href={`/u/${r.author.username}`}
                                  className="font-semibold text-slate-300 hover:text-emerald-400"
                                >
                                  {r.author.avatarEmoji} {r.author.displayName}
                                </Link>
                                <p className="text-slate-300">{r.body}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        {replyTargetId === c.id && (
                          <div className="flex gap-2 pt-1">
                            <input
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder="Write a helpful reply..."
                              className="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                            />
                            <button
                              type="button"
                              onClick={() => handlePostReply(c.id)}
                              className="rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs px-3 py-1.5 cursor-pointer"
                            >
                              Reply
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
