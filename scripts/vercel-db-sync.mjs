import { execSync } from "node:child_process";

const dbUrl = process.env.DATABASE_URL || "";

if (dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://")) {
  console.log("🗄️  PostgreSQL DATABASE_URL detected — syncing Prisma schema...");
  execSync("npx prisma db push --skip-generate", { stdio: "inherit" });
  console.log("📦 Running idempotent KA Community Archive seed...");
  execSync("npx tsx scripts/import-ka.ts --mode=seed", { stdio: "inherit" });
} else {
  console.log("ℹ️  No PostgreSQL DATABASE_URL set yet — skipping DB sync during build.");
}
