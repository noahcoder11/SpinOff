# SpinOff

**SpinOff** is an open-source creative coding platform built to preserve and carry forward the **Khan Academy Computer Programming community** — complete with live in-browser sandboxes, Spin-off trees, Tips & Thanks, Questions, Help Requests, Community Lounge discussions, and a Khan Academy importer CLI.

## Features

- **Classic KA Environments + Extensible Runtime Registry**
  - **Processing.js (PJS)**: Self-contained HTML5 Canvas Processing.js-compatible runtime (`draw`, `fill`, `ellipse`, `rect`, `noise`, `PVector`, degree-based trig, mouse/keyboard events, live console).
  - **HTML / CSS / JS Webpages**: Sandboxed live DOM preview with console/error capture.
  - **SQL Playground**: Live in-browser SQL engine (`CREATE TABLE`, `INSERT`, `SELECT`, `JOIN`, `GROUP BY`, `ORDER BY`, aggregates, schema viewer).
  - **Built for More Languages**: Add new environments (such as `p5.js`, `Python/Pyodide`, or `GLSL` shaders) by registering a single `RuntimeDefinition` plugin in `src/lib/runtimes/`.
- **Social & Learning Features**
  - **Hotlist / Top / Recent** browse feed with instant search and runtime filtering.
  - **One-Click Spin-offs** linking every remix back to its parent program.
  - **Tips & Thanks, Questions, and Help Requests** with threaded replies on every program.
  - **Community Lounge** for Showcases, Game Jams & Collaborations, Help, and Tutorials.
  - **Account Claiming** so imported KA creators can take ownership of their archived profiles.
- **Khan Academy Importer CLI (`scripts/import-ka.ts`)**
  - Supports querying KA's GraphQL API (`--mode=live`), importing local JSON archive dumps (`--from-file=dump.json`), and seeding the curated KA Community Archive (`--mode=seed` / `--mode=auto`).

## Getting Started

```bash
npm install
npx prisma db push
npm run import:ka
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to explore the Hotlist, run programs live, or create a new program.

## Importer CLI Usage

```bash
# Auto mode (attempts live KA GraphQL API, falls back to curated archive)
npm run import:ka

# Live KA GraphQL mode
npm run import:ka:live -- --sort=HOT --pages=5 --limit=25

# Import from an exported KA JSON dump
npx tsx scripts/import-ka.ts --from-file=./ka-dump.json

# Seed curated KA Community Archive directly
npm run import:ka:seed
```

## Tech Stack

- **Next.js 16** (App Router, TypeScript)
- **Tailwind CSS v4**
- **Prisma ORM** (SQLite for local dev, PostgreSQL-ready)
- **Zero-dependency in-browser sandboxed runners** (`iframe sandbox="allow-scripts"`)
