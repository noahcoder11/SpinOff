"use client";

import Link from "next/link";
import { useState } from "react";
import {
  MessageSquare,
  Plus,
  Send,
  Code2,
  Sparkles,
  Users,
  HelpCircle,
  BookOpen,
} from "lucide-react";

interface AuthorMini {
  id: string;
  username: string;
  displayName: string;
  avatarColor: string;
  avatarEmoji: string;
}

export interface DiscussionNode {
  id: string;
  category: string;
  title: string;
  body: string;
  upvotes: number;
  createdAt: string;
  author: AuthorMini;
  program?: { id: string; title: string; environment: string } | null;
  replies: Array<{
    id: string;
    body: string;
    createdAt: string;
    author: AuthorMini;
  }>;
}

const CATEGORIES = [
  { id: "ALL", label: "All Threads", icon: MessageSquare },
  { id: "GENERAL", label: "General", icon: Sparkles },
  { id: "SHOWCASE", label: "Showcase", icon: Code2 },
  { id: "COLLAB", label: "Collabs & Jams", icon: Users },
  { id: "HELP", label: "Help", icon: HelpCircle },
  { id: "TUTORIAL", label: "Tutorials", icon: BookOpen },
];

export function CommunityClient({
  initialPosts,
}: {
  initialPosts: DiscussionNode[];
}) {
  const [posts, setPosts] = useState<DiscussionNode[]>(initialPosts);
  const [category, setCategory] = useState("ALL");
  const [composerOpen, setComposerOpen] = useState(false);
  const [newCategory, setNewCategory] = useState("GENERAL");
  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [error, setError] = useState("");
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");

  const visible =
    category === "ALL"
      ? posts
      : posts.filter((p) => p.category === category);

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/discussions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: newCategory,
        title: newTitle,
        body: newBody,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Sign in to start a discussion.");
      return;
    }
    setPosts((prev) => [data.post, ...prev]);
    setNewTitle("");
    setNewBody("");
    setComposerOpen(false);
  }

  async function handleReply(postId: string) {
    if (!replyBody.trim()) return;
    setError("");
    const res = await fetch(`/api/discussions/${postId}/replies`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: replyBody }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Sign in to reply.");
      return;
    }
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, replies: [...p.replies, data.reply] } : p
      )
    );
    setReplyBody("");
    setReplyOpenId(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => {
            const Icon = c.icon;
            const active = category === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setCategory(c.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-emerald-500 text-slate-950 border-emerald-500"
                    : "bg-[#0f1626] text-slate-300 border-slate-800 hover:border-slate-600"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {c.label}
              </button>
            );
          })}
        </div>

        <button
          onClick={() => setComposerOpen((o) => !o)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm px-4 py-2.5 transition-colors cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          New Discussion
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-sm px-4 py-2.5">
          {error}
        </div>
      )}

      {composerOpen && (
        <form
          onSubmit={handleCreatePost}
          className="rounded-2xl border border-slate-700 bg-[#0f1626] p-5 space-y-3.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white"
            >
              <option value="GENERAL">General</option>
              <option value="SHOWCASE">Showcase</option>
              <option value="COLLAB">Collabs &amp; Jams</option>
              <option value="HELP">Help</option>
              <option value="TUTORIAL">Tutorial</option>
            </select>
            <input
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Discussion title..."
              className="sm:col-span-3 rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
          <textarea
            required
            rows={3}
            value={newBody}
            onChange={(e) => setNewBody(e.target.value)}
            placeholder="Share an idea, ask a coding question, or organize a collaboration..."
            className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="px-4 py-2 rounded-lg text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs px-4 py-2 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              Post Thread
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {visible.map((post) => (
          <article
            key={post.id}
            className="rounded-2xl border border-slate-800/90 bg-[#0f1626] p-5 space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-800 text-emerald-300 border border-slate-700">
                  {post.category}
                </span>
                <Link
                  href={`/u/${post.author.username}`}
                  className="flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white"
                >
                  <span
                    className="h-5 w-5 rounded-full inline-flex items-center justify-center text-[11px]"
                    style={{ backgroundColor: post.author.avatarColor }}
                  >
                    {post.author.avatarEmoji}
                  </span>
                  {post.author.displayName}
                </Link>
              </div>
              <button
                onClick={() =>
                  setReplyOpenId(replyOpenId === post.id ? null : post.id)
                }
                className="text-xs text-sky-400 hover:text-sky-300 font-medium cursor-pointer"
              >
                Reply ({post.replies.length})
              </button>
            </div>

            <h3 className="text-lg font-bold text-white">{post.title}</h3>
            <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
              {post.body}
            </p>

            {post.program && (
              <Link
                href={`/p/${post.program.id}`}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-emerald-500/50 px-3.5 py-2 text-xs text-emerald-300 transition-colors"
              >
                <Code2 className="h-4 w-4" />
                Open linked program: <strong>{post.program.title}</strong>
              </Link>
            )}

            {post.replies.length > 0 && (
              <div className="pl-4 border-l-2 border-slate-800 space-y-2.5 pt-1">
                {post.replies.map((r) => (
                  <div key={r.id} className="text-xs space-y-1">
                    <Link
                      href={`/u/${r.author.username}`}
                      className="font-semibold text-slate-200 hover:text-emerald-400"
                    >
                      {r.author.avatarEmoji} {r.author.displayName}
                    </Link>
                    <p className="text-slate-300 leading-relaxed">{r.body}</p>
                  </div>
                ))}
              </div>
            )}

            {replyOpenId === post.id && (
              <div className="flex gap-2 pt-2">
                <input
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="Write a reply to this thread..."
                  className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={() => handleReply(post.id)}
                  className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs px-4 py-2 cursor-pointer"
                >
                  Reply
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
