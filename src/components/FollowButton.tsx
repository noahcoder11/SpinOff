"use client";

import { useState } from "react";
import { UserPlus, UserCheck } from "lucide-react";

export function FollowButton({
  username,
  initialFollowing,
  initialCount,
}: {
  username: string;
  initialFollowing: boolean;
  initialCount: number;
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [count, setCount] = useState(initialCount);
  const [msg, setMsg] = useState("");

  async function toggle() {
    setMsg("");
    const res = await fetch(`/api/users/${username}/follow`, {
      method: "POST",
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Sign in to follow");
      return;
    }
    setFollowing(data.following);
    setCount((c) => (data.following ? c + 1 : Math.max(0, c - 1)));
  }

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={toggle}
        className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold border transition-colors cursor-pointer ${
          following
            ? "bg-slate-800 text-emerald-300 border-emerald-500/40"
            : "bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-500"
        }`}
      >
        {following ? (
          <>
            <UserCheck className="h-4 w-4" />
            Following · {count}
          </>
        ) : (
          <>
            <UserPlus className="h-4 w-4" />
            Follow · {count}
          </>
        )}
      </button>
      {msg && <span className="text-xs text-amber-300">{msg}</span>}
    </div>
  );
}
