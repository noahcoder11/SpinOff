import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword } from "@/lib/auth";

const registerSchema = z.object({
  username: z
    .string()
    .min(2)
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/, "Letters, numbers, and underscores only"),
  displayName: z.string().min(1).max(40),
  password: z.string().min(6).max(100),
  bio: z.string().max(300).optional(),
  claimImported: z.boolean().optional(),
});

const EMOJIS = ["🚀", "⚡", "🎨", "🕹️", "🌌", "🧠", "🌿", "🔥"];
const COLORS = ["#059669", "#0284c7", "#7c3aed", "#d97706", "#e11d48", "#0f766e"];

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const normalizedUsername = parsed.data.username.toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { username: normalizedUsername },
    });

    const passwordHash = await hashPassword(parsed.data.password);

    if (existing) {
      if (existing.isImported && !existing.isClaimed && parsed.data.claimImported) {
        const claimed = await prisma.user.update({
          where: { id: existing.id },
          data: {
            displayName: parsed.data.displayName,
            bio: parsed.data.bio ?? existing.bio,
            passwordHash,
            isClaimed: true,
          },
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarColor: true,
            avatarEmoji: true,
            kaid: true,
            isImported: true,
            isClaimed: true,
          },
        });
        await createSession(claimed.id);
        return NextResponse.json({ user: claimed, claimed: true });
      }
      return NextResponse.json(
        {
          error: existing.isImported && !existing.isClaimed
            ? "This is an unclaimed imported KA profile! Check 'Claim imported KA profile' to take ownership."
            : "Username is already taken.",
        },
        { status: 409 }
      );
    }

    const user = await prisma.user.create({
      data: {
        username: normalizedUsername,
        displayName: parsed.data.displayName,
        bio: parsed.data.bio || "Maker on SpinOff",
        passwordHash,
        avatarEmoji: EMOJIS[Math.floor(Math.random() * EMOJIS.length)],
        avatarColor: COLORS[Math.floor(Math.random() * COLORS.length)],
        isImported: false,
        isClaimed: true,
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarColor: true,
        avatarEmoji: true,
        isImported: true,
        isClaimed: true,
      },
    });

    await createSession(user.id);
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to register" }, { status: 500 });
  }
}
