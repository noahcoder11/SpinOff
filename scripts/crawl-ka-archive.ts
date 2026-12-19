import fs from "fs";
import path from "path";
import { fetchKaHotlistPage, fetchKaProgramDetail } from "../src/lib/ka-api";

/**
 * Resumable Full-Archive Khan Academy Crawler
 *
 * Saves pagination cursors to `ka-crawl-state.json` after every page so you can
 * safely stop & resume archiving thousands (or tens of thousands) of KA programs
 * before Khan Academy removes social/browse endpoints.
 *
 * Usage:
 *   # Mode 1: Archive full JSONL backup to disk (unlimited size, zero DB cost)
 *   npx tsx scripts/crawl-ka-archive.ts --sorts=TOP,HOT,RECENT --pages=500 --out=ka-archive.jsonl
 *
 *   # Mode 2: Stream batches directly into a live SpinOff server
 *   SPINOFF_SESSION_SECRET=... npx tsx scripts/crawl-ka-archive.ts \
 *     --target=https://spinoff-five.vercel.app/api/admin/import-ka --sorts=TOP,HOT,RECENT --pages=100
 */

interface CrawlState {
  cursors: Record<string, string | null>;
  completedSorts: string[];
  totalArchived: number;
  seenIds: Record<string, true>;
}

const STATE_FILE = path.resolve("ka-crawl-state.json");

function loadState(): CrawlState {
  if (fs.existsSync(STATE_FILE)) {
    return JSON.parse(fs.readFileSync(STATE_FILE, "utf-8"));
  }
  return { cursors: {}, completedSorts: [], totalArchived: 0, seenIds: {} };
}

function saveState(state: CrawlState) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

function parseArgs() {
  const args = process.argv.slice(2);
  let sorts: Array<"TOP" | "HOT" | "RECENT"> = ["TOP", "HOT", "RECENT"];
  let pages = 50;
  let itemsPerPage = 25;
  let outFile = "ka-archive.jsonl";
  let targetUrl = "";
  let delayMs = 350;

  for (const a of args) {
    if (a.startsWith("--sorts=")) {
      sorts = a
        .split("=")[1]
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter((s): s is "TOP" | "HOT" | "RECENT" =>
          ["TOP", "HOT", "RECENT"].includes(s)
        );
    } else if (a.startsWith("--pages=")) {
      pages = Math.max(1, Number(a.split("=")[1]) || 50);
    } else if (a.startsWith("--limit=")) {
      itemsPerPage = Math.min(40, Math.max(5, Number(a.split("=")[1]) || 25));
    } else if (a.startsWith("--out=")) {
      outFile = a.split("=")[1];
    } else if (a.startsWith("--target=")) {
      targetUrl = a.split("=")[1];
    } else if (a.startsWith("--delay=")) {
      delayMs = Math.max(100, Number(a.split("=")[1]) || 350);
    }
  }
  return { sorts, pages, itemsPerPage, outFile, targetUrl, delayMs };
}

async function main() {
  const opts = parseArgs();
  const state = loadState();
  const secret = process.env.SPINOFF_SESSION_SECRET || "";

  console.log(
    `🗄️  SpinOff Resumable KA Crawler | sorts=${opts.sorts.join(",")} | maxPagesPerSort=${opts.pages}`
  );
  console.log(
    opts.targetUrl
      ? `🌐 Streaming into live SpinOff endpoint: ${opts.targetUrl}`
      : `💾 Writing JSONL backup to: ${path.resolve(opts.outFile)}`
  );

  for (const sort of opts.sorts) {
    if (state.completedSorts.includes(sort)) {
      console.log(`✅ Sort ${sort} already completed in ${STATE_FILE}, skipping.`);
      continue;
    }

    let cursor: string | null = state.cursors[sort] ?? null;

    for (let pageNum = 1; pageNum <= opts.pages; pageNum++) {
      if (opts.targetUrl) {
        const res = await fetch(opts.targetUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${secret}`,
          },
          body: JSON.stringify({
            sort,
            cursor,
            itemsPerPage: opts.itemsPerPage,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          console.error(`❌ ${sort} p${pageNum} error:`, data);
          break;
        }
        state.totalArchived = data.totalPrograms ?? state.totalArchived + data.programsUpserted;
        state.cursors[sort] = data.nextCursor ?? null;
        if (data.complete || !data.nextCursor) {
          state.completedSorts.push(sort);
        }
        saveState(state);
        console.log(
          `[${sort} p${pageNum}] +${data.programsUpserted} progs, +${data.usersCreated} users | DB total: ${data.totalPrograms} progs, ${data.totalUsers} users`
        );
        if (data.complete || !data.nextCursor) break;
        cursor = data.nextCursor;
      } else {
        const page = await fetchKaHotlistPage({
          sort,
          cursor,
          itemsPerPage: opts.itemsPerPage,
        });

        let written = 0;
        const lines: string[] = [];
        const unvisited = page.programs.filter((p) => !state.seenIds[p.id]);

        for (let i = 0; i < unvisited.length; i += 6) {
          const chunk = unvisited.slice(i, i + 6);
          const details = await Promise.all(
            chunk.map((item) => fetchKaProgramDetail(item.id).catch(() => null))
          );
          for (let j = 0; j < chunk.length; j++) {
            const detail = details[j];
            if (!detail || !detail.revision?.code) continue;
            lines.push(JSON.stringify(detail));
            state.seenIds[chunk[j].id] = true;
            written++;
            state.totalArchived++;
          }
        }

        if (lines.length > 0) {
          fs.appendFileSync(opts.outFile, lines.join("\n") + "\n");
        }
        state.cursors[sort] = page.cursor;
        if (page.complete || !page.cursor) {
          state.completedSorts.push(sort);
        }
        saveState(state);
        console.log(
          `[${sort} p${pageNum}] +${written} archived to ${opts.outFile} | Total unique archived: ${state.totalArchived}`
        );
        if (page.complete || !page.cursor) break;
        cursor = page.cursor;
      }

      await new Promise((r) => setTimeout(r, opts.delayMs));
    }
  }

  console.log(`\n✨ Crawl session complete! State saved to ${STATE_FILE}.\n`);
}

main().catch((err) => {
  console.error("Crawler fatal error:", err);
  process.exit(1);
});
