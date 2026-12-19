"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Code2,
  Compass,
  MessageSquare,
  GraduationCap,
  Archive,
  Plus,
  LogOut,
  User as UserIcon,
  Sparkles,
  X,
} from "lucide-react";

export interface NavUser {
  id: string;
  username: string;
  displayName: string;
  avatarColor: string;
  avatarEmoji: string;
}

export function Navbar({ initialUser }: { initialUser: NavUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<NavUser | null>(initialUser);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [claimImported, setClaimImported] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const navItems = [
    { href: "/", label: "Hotlist", icon: Compass },
    { href: "/community", label: "Community", icon: MessageSquare },
    { href: "/learn", label: "Learn", icon: GraduationCap },
    { href: "/import", label: "Import", icon: Archive },
  ];

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const endpoint =
        authMode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        authMode === "login"
          ? { username, password }
          : {
              username,
              displayName: displayName || username,
              password,
              claimImported,
            };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed");
      } else {
        setUser(data.user);
        setAuthOpen(false);
        setPassword("");
        router.refresh();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.refresh();
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#090d16]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-400 to-sky-500 flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform">
                <Code2 className="h-5 w-5 text-slate-950 stroke-[2.5]" />
              </div>
              <div className="leading-tight">
                <span className="font-bold text-lg tracking-tight text-white">
                  Spin<span className="text-emerald-400">Off</span>
                </span>
                <span className="hidden sm:block text-[10px] uppercase tracking-widest text-slate-400">
                  KA Community Archive
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? "bg-slate-800/90 text-white"
                        : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/40"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm px-3.5 py-2 transition-colors shadow-sm shadow-emerald-500/20"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>New Program</span>
            </Link>

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href={`/u/${user.username}`}
                  className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-sm transition-colors"
                >
                  <span
                    className="h-6 w-6 rounded-full flex items-center justify-center text-xs"
                    style={{ backgroundColor: user.avatarColor }}
                  >
                    {user.avatarEmoji}
                  </span>
                  <span className="hidden sm:inline font-medium text-slate-100">
                    {user.displayName}
                  </span>
                </Link>
                <button
                  onClick={handleLogout}
                  title="Sign out"
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setAuthMode("login");
                  setAuthOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-sm font-medium px-3.5 py-2 transition-colors cursor-pointer"
              >
                <UserIcon className="h-4 w-4" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {authOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-[#0f172a] p-6 shadow-2xl relative">
            <button
              onClick={() => setAuthOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="h-5 w-5 text-emerald-400" />
              <h2 className="text-xl font-bold text-white">
                {authMode === "login"
                  ? "Welcome back to SpinOff"
                  : "Join SpinOff"}
              </h2>
            </div>
            <p className="text-sm text-slate-400 mb-5">
              {authMode === "login"
                ? "Sign in to save programs, vote, spin off, and chat."
                : "Create an account or claim your imported Khan Academy profile."}
            </p>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800 mb-5">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setError("");
                }}
                className={`py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                  authMode === "login"
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("register");
                  setError("");
                }}
                className={`py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                  authMode === "register"
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Create / Claim
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-sm px-3 py-2">
                {error}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. aurora_pjs"
                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {authMode === "register" && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Aurora Chen"
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {authMode === "register" && (
                <label className="flex items-start gap-2.5 text-xs text-slate-300 bg-slate-900/70 border border-slate-800 rounded-lg p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={claimImported}
                    onChange={(e) => setClaimImported(e.target.checked)}
                    className="mt-0.5 rounded accent-emerald-500"
                  />
                  <span>
                    <strong className="text-emerald-300">
                      Claim imported KA profile
                    </strong>{" "}
                    — If this username was imported from Khan Academy, link it to
                    your new password and keep all its programs!
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold py-2.5 text-sm transition-colors cursor-pointer"
              >
                {submitting
                  ? "Working..."
                  : authMode === "login"
                  ? "Sign In"
                  : claimImported
                  ? "Claim KA Profile"
                  : "Create Account"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
