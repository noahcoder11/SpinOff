import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";
import { computeHotScore } from "../src/lib/auth";
import { importKaHotlistBatch } from "../src/lib/ka-api";
import {
  ARCHIVED_DISCUSSIONS,
  ARCHIVED_KA_PROGRAMS,
  ARCHIVED_KA_USERS,
} from "./ka-archive-data";

const prisma = new PrismaClient();

const KA_GRAPHQL_BASE = "https://www.khanacademy.org/api/internal/graphql";

interface CliOptions {
  mode: "auto" | "live" | "seed";
  fromFile?: string;
  sort: "HOT" | "TOP" | "RECENT";
  pages: number;
  itemsPerPage: number;
  delayMs: number;
}

function parseArgs(): CliOptions {
  const args = process.argv.slice(2);
  const opts: CliOptions = {
    mode: "auto",
    sort: "HOT",
    pages: 2,
    itemsPerPage: 20,
    delayMs: 500,
  };
  for (const arg of args) {
    if (arg.startsWith("--mode=")) {
      const v = arg.split("=")[1];
      if (v === "live" || v === "seed" || v === "auto") opts.mode = v;
    } else if (arg.startsWith("--from-file=")) {
      opts.fromFile = arg.split("=")[1];
    } else if (arg.startsWith("--sort=")) {
      const v = arg.split("=")[1].toUpperCase();
      if (v === "HOT" || v === "TOP" || v === "RECENT") opts.sort = v;
    } else if (arg.startsWith("--pages=")) {
      opts.pages = Math.max(1, Number(arg.split("=")[1]) || 2);
    } else if (arg.startsWith("--limit=")) {
      opts.itemsPerPage = Math.max(1, Math.min(50, Number(arg.split("=")[1]) || 20));
    }
  }
  return opts;
}

function slugifyUsername(raw: string, fallbackId: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 24);
  return cleaned || `ka_user_${fallbackId.slice(-6)}`;
}

function mapKaUserAuthoredType(kaType?: string): string {
  const t = (kaType || "").toLowerCase();
  if (t.includes("webpage") || t.includes("html")) return "webpage";
  if (t.includes("sql")) return "sql";
  return "pjs";
}

const AVATAR_PALETTE = [
  "#059669",
  "#0284c7",
  "#7c3aed",
  "#d97706",
  "#e11d48",
  "#0f766e",
  "#4f46e5",
];

function pickColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

interface KaScratchpadRecord {
  id: string;
  title: string;
  code: string;
  environment?: string;
  userAuthoredContentType?: string;
  width?: number;
  height?: number;
  sumVotesIncremented?: number;
  displayableSpinoffCount?: number;
  authorKaid?: string;
  authorNickname?: string;
  authorUsername?: string;
  originScratchpadId?: string | null;
  created?: string;
}

async function fetchLiveKaHotlist(opts: CliOptions): Promise<KaScratchpadRecord[]> {
  const collected: KaScratchpadRecord[] = [];
  let cursor: string | null = null;

  for (let page = 0; page < opts.pages; page++) {
    const res = await fetch(`${KA_GRAPHQL_BASE}/hotlist?lang=en`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "SpinOff-Community-Archiver/1.0",
      },
      body: JSON.stringify({
        operationName: "hotlist",
        variables: {
          curationNodeId: "x7c025107",
          onlyOfficialProjectSpinoffs: false,
          sort: opts.sort,
          pageInfo: { cursor, itemsPerPage: opts.itemsPerPage },
        },
        query:
          "query hotlist($curationNodeId: String, $onlyOfficialProjectSpinoffs: Boolean, $sort: ListProgramSortOrder, $pageInfo: ListProgramsPageInfo) { listTopPrograms(curationNodeId: $curationNodeId, onlyOfficialProjectSpinoffs: $onlyOfficialProjectSpinoffs, sort: $sort, pageInfo: $pageInfo) { complete cursor programs { id title authorKaid authorNickname displayableSpinoffCount sumVotesIncremented } } }",
      }),
    });

    const text = await res.text();
    if (!res.ok || text.includes("Operation not found in safelist")) {
      throw new Error(
        `Khan Academy GraphQL API returned: ${text.slice(0, 140)} (HTTP ${res.status})`
      );
    }

    const json = JSON.parse(text);
    const list = json?.data?.listTopPrograms;
    if (!list || !Array.isArray(list.programs)) break;

    for (const p of list.programs) {
      collected.push({
        id: String(p.id),
        title: p.title || "Untitled KA Program",
        code: p.revision?.code || "// Imported from Khan Academy",
        userAuthoredContentType: p.userAuthoredContentType || "pjs",
        width: p.width || 400,
        height: p.height || 400,
        sumVotesIncremented: p.sumVotesIncremented || 0,
        displayableSpinoffCount: p.displayableSpinoffCount || 0,
        authorKaid: p.authorKaid || `kaid_unknown_${p.id}`,
        authorNickname: p.authorNickname || "KA Creator",
      });
    }

    if (list.complete || !list.cursor) break;
    cursor = list.cursor;
    await new Promise((r) => setTimeout(r, opts.delayMs));
  }

  return collected;
}

async function importRawRecords(records: KaScratchpadRecord[]) {
  let usersImported = 0;
  let programsImported = 0;

  for (const rec of records) {
    const kaid = rec.authorKaid || `kaid_imported_${rec.id}`;
    const displayName = rec.authorNickname || rec.authorUsername || "KA Creator";
    const username = slugifyUsername(rec.authorUsername || displayName, kaid);

    let user = await prisma.user.findFirst({
      where: { OR: [{ kaid }, { username }] },
    });
    if (!user) {
      user = await prisma.user.create({
        data: {
          username,
          displayName,
          kaid,
          kaUsername: rec.authorUsername || displayName,
          avatarColor: pickColor(kaid),
          avatarEmoji: "✨",
          isImported: true,
          isClaimed: false,
        },
      });
      usersImported++;
    }

    const createdAt = rec.created ? new Date(rec.created) : new Date();
    const votes = rec.sumVotesIncremented ?? 0;
    const spinoffs = rec.displayableSpinoffCount ?? 0;
    const env = rec.environment || mapKaUserAuthoredType(rec.userAuthoredContentType);

    await prisma.program.upsert({
      where: { kaId: String(rec.id) },
      update: {
        title: rec.title,
        code: rec.code,
        importedVotes: votes,
        voteCount: votes,
        importedSpinoffs: spinoffs,
        spinoffCount: spinoffs,
        hotScore: computeHotScore(votes, spinoffs, createdAt),
      },
      create: {
        kaId: String(rec.id),
        title: rec.title,
        description: `Imported from Khan Academy (Program #${rec.id})`,
        environment: env,
        code: rec.code,
        width: rec.width ?? (env === "pjs" ? 400 : 600),
        height: rec.height ?? (env === "pjs" ? 400 : 450),
        authorId: user.id,
        importedVotes: votes,
        voteCount: votes,
        importedSpinoffs: spinoffs,
        spinoffCount: spinoffs,
        hotScore: computeHotScore(votes, spinoffs, createdAt),
        createdAt,
      },
    });
    programsImported++;
  }

  return { usersImported, programsImported, commentsImported: 0 };
}

async function importCuratedArchive() {
  let usersImported = 0;
  let programsImported = 0;
  let commentsImported = 0;

  const userByUsername = new Map<string, string>();

  // 1. Upsert archived KA users
  for (const u of ARCHIVED_KA_USERS) {
    const existing = await prisma.user.findUnique({ where: { kaid: u.kaid } });
    const saved = await prisma.user.upsert({
      where: { kaid: u.kaid },
      update: {
        displayName: u.displayName,
        bio: u.bio,
        kaPoints: u.kaPoints,
      },
      create: {
        username: u.username,
        displayName: u.displayName,
        bio: u.bio,
        avatarColor: u.avatarColor,
        avatarEmoji: u.avatarEmoji,
        kaid: u.kaid,
        kaUsername: u.kaUsername,
        kaPoints: u.kaPoints,
        isImported: true,
        isClaimed: false,
      },
    });
    if (!existing) usersImported++;
    userByUsername.set(u.username, saved.id);
  }

  // 2. Upsert archived KA programs (base programs first, then spin-offs)
  const programByKaId = new Map<string, string>();
  const ordered = [
    ...ARCHIVED_KA_PROGRAMS.filter((p) => !p.originKaId),
    ...ARCHIVED_KA_PROGRAMS.filter((p) => Boolean(p.originKaId)),
  ];

  for (const p of ordered) {
    const authorId = userByUsername.get(p.authorUsername);
    if (!authorId) continue;
    const originId = p.originKaId ? programByKaId.get(p.originKaId) ?? null : null;
    const createdAt = new Date(Date.now() - p.daysAgo * 24 * 60 * 60 * 1000);
    const existing = await prisma.program.findUnique({ where: { kaId: p.kaId } });

    const saved = await prisma.program.upsert({
      where: { kaId: p.kaId },
      update: {
        title: p.title,
        description: p.description,
        code: p.code,
        tags: p.tags,
        originId,
        hotScore: computeHotScore(p.importedVotes, p.importedSpinoffs, createdAt),
      },
      create: {
        kaId: p.kaId,
        title: p.title,
        description: p.description,
        environment: p.environment,
        code: p.code,
        width: p.width,
        height: p.height,
        tags: p.tags,
        isOfficial: Boolean(p.isOfficial),
        authorId,
        originId,
        importedVotes: p.importedVotes,
        voteCount: p.importedVotes,
        importedSpinoffs: p.importedSpinoffs,
        spinoffCount: p.importedSpinoffs,
        hotScore: computeHotScore(p.importedVotes, p.importedSpinoffs, createdAt),
        createdAt,
      },
    });
    if (!existing) programsImported++;
    programByKaId.set(p.kaId, saved.id);

    // 3. Upsert archived comments & replies
    for (let idx = 0; idx < p.comments.length; idx++) {
      const c = p.comments[idx];
      const commentAuthorId = userByUsername.get(c.authorUsername);
      if (!commentAuthorId) continue;
      const key = `ka_fb_${p.kaId}_${idx}`;
      const existingComment = await prisma.comment.findUnique({
        where: { kaFeedbackKey: key },
      });
      if (!existingComment) {
        const parent = await prisma.comment.create({
          data: {
            kaFeedbackKey: key,
            kind: c.kind,
            body: c.body,
            upvotes: c.upvotes,
            programId: saved.id,
            authorId: commentAuthorId,
          },
        });
        commentsImported++;

        for (let rIdx = 0; rIdx < (c.replies?.length || 0); rIdx++) {
          const rep = c.replies![rIdx];
          const repAuthorId = userByUsername.get(rep.authorUsername);
          if (!repAuthorId) continue;
          await prisma.comment.create({
            data: {
              kaFeedbackKey: `${key}_r${rIdx}`,
              kind: "REPLY",
              body: rep.body,
              programId: saved.id,
              authorId: repAuthorId,
              parentId: parent.id,
            },
          });
          commentsImported++;
        }
      }
    }
  }

  // 4. Seed community discussions if empty
  const existingPosts = await prisma.discussionPost.count();
  if (existingPosts === 0) {
    for (const d of ARCHIVED_DISCUSSIONS) {
      const authorId = userByUsername.get(d.authorUsername);
      if (!authorId) continue;
      const post = await prisma.discussionPost.create({
        data: {
          category: d.category,
          title: d.title,
          body: d.body,
          upvotes: d.upvotes,
          authorId,
          programId: d.programKaId ? programByKaId.get(d.programKaId) ?? null : null,
        },
      });
      for (const rep of d.replies) {
        const repAuthorId = userByUsername.get(rep.authorUsername);
        if (!repAuthorId) continue;
        await prisma.discussionReply.create({
          data: {
            postId: post.id,
            authorId: repAuthorId,
            body: rep.body,
          },
        });
      }
    }
  }

  return { usersImported, programsImported, commentsImported };
}

async function main() {
  const opts = parseArgs();
  console.log(`\n🚀 SpinOff Khan Academy Importer (mode=${opts.mode})`);

  const run = await prisma.importRun.create({
    data: {
      mode: opts.fromFile ? "file" : opts.mode,
      source: opts.fromFile || KA_GRAPHQL_BASE,
      status: "RUNNING",
    },
  });

  try {
    let summary = { usersImported: 0, programsImported: 0, commentsImported: 0 };
    let notes = "";

    if (opts.fromFile) {
      const abs = path.resolve(opts.fromFile);
      console.log(`📂 Importing KA archive JSON from ${abs}...`);
      const raw = JSON.parse(fs.readFileSync(abs, "utf-8"));
      const records: KaScratchpadRecord[] = Array.isArray(raw) ? raw : raw.programs || [];
      summary = await importRawRecords(records);
      notes = `Imported from local JSON dump (${records.length} records)`;
    } else if (opts.mode === "live" || opts.mode === "auto") {
      try {
        console.log(`🌐 Querying Khan Academy GraphQL API (${opts.sort}, ${opts.pages} pages)...`);
        let cursor: string | null = null;
        let totalUsers = 0;
        let totalPrograms = 0;
        for (let page = 0; page < opts.pages; page++) {
          const batch = await importKaHotlistBatch({
            sort: opts.sort,
            cursor,
            itemsPerPage: opts.itemsPerPage,
            concurrency: 6,
          });
          totalUsers += batch.usersCreated;
          totalPrograms += batch.programsUpserted;
          console.log(
            `   Page ${page + 1}: +${batch.programsUpserted} programs, +${batch.usersCreated} users (skipped ${batch.skipped})`
          );
          if (batch.complete || !batch.nextCursor) break;
          cursor = batch.nextCursor;
          await new Promise((r) => setTimeout(r, opts.delayMs));
        }
        summary = { usersImported: totalUsers, programsImported: totalPrograms, commentsImported: 0 };
        notes = `Live KA GraphQL import succeeded (${totalPrograms} programs, ${totalUsers} users)`;
        console.log(`✅ Live KA import fetched ${totalPrograms} programs and ${totalUsers} users.`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(`⚠️  Live KA GraphQL unavailable: ${msg}`);
        if (opts.mode === "live") throw err;
        console.log(`📦 Falling back to curated KA Community Archive seed...`);
        summary = await importCuratedArchive();
        notes = `Live KA API blocked by safelist; imported curated KA Community Archive (${summary.usersImported} users, ${summary.programsImported} programs, ${summary.commentsImported} comments)`;
      }
    } else {
      console.log(`📦 Importing curated KA Community Archive...`);
      summary = await importCuratedArchive();
      notes = `Imported curated KA Community Archive`;
    }

    await prisma.importRun.update({
      where: { id: run.id },
      data: {
        status: "COMPLETED",
        usersImported: summary.usersImported,
        programsImported: summary.programsImported,
        commentsImported: summary.commentsImported,
        notes,
        finishedAt: new Date(),
      },
    });

    console.log(
      `\n✨ Import complete! Users: +${summary.usersImported}, Programs: +${summary.programsImported}, Comments: +${summary.commentsImported}\n`
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await prisma.importRun.update({
      where: { id: run.id },
      data: {
        status: "FAILED",
        notes: msg,
        finishedAt: new Date(),
      },
    });
    console.error(`❌ Import failed: ${msg}`);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

main();
