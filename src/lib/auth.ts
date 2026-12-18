import crypto from "crypto";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

const SESSION_COOKIE = "spinoff_session";
const SECRET =
  process.env.SPINOFF_SESSION_SECRET || "spinoff-dev-secret-change-in-production";

function signToken(payload: string): string {
  const hmac = crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
  return `${payload}.${hmac}`;
}

function verifyToken(token: string): string | null {
  const lastDot = token.lastIndexOf(".");
  if (lastDot === -1) return null;
  const payload = token.slice(0, lastDot);
  const sig = token.slice(lastDot + 1);
  const expected = crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  return payload;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: string) {
  const token = signToken(userId);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;
    const userId = verifyToken(token);
    if (!userId) return null;
    return await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        displayName: true,
        bio: true,
        avatarColor: true,
        avatarEmoji: true,
        avatarUrl: true,
        kaid: true,
        kaUsername: true,
        kaPoints: true,
        isImported: true,
        isClaimed: true,
        createdAt: true,
      },
    });
  } catch {
    return null;
  }
}

export function computeHotScore(
  voteCount: number,
  spinoffCount: number,
  createdAt: Date
): number {
  const ageHours = Math.max(
    1,
    (Date.now() - createdAt.getTime()) / (1000 * 60 * 60)
  );
  const engagement = voteCount + spinoffCount * 2.5 + 1;
  return Number((engagement / Math.pow(ageHours + 2, 0.65)).toFixed(4));
}
