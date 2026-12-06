// Shared safety guard for the MongoDB schema workflow. Refuses production-like targets by default.
import assert from "node:assert/strict";

const LOOPBACK = ["127.0.0.1", "localhost", "[::1]"];

export function resolveTarget(argv = process.argv.slice(2)) {
  const url = process.env.DATABASE_URL;
  assert(url, "DATABASE_URL is not set. Copy .env.example to .env or export it in your shell.");
  const target = new URL(url);
  assert(target.protocol === "mongodb:" || target.protocol === "mongodb+srv:", "DATABASE_URL must be a MongoDB URL.");
  const database = target.pathname.replace(/^\//, "");
  assert(database, "DATABASE_URL must name a database.");
  const local = target.protocol === "mongodb:" && LOOPBACK.includes(target.hostname);
  const hosted = Boolean(process.env.VERCEL || process.env.NODE_ENV === "production");
  if (!local || hosted) {
    assert(argv.includes("--allow-remote") && process.env.ALLOW_REMOTE_DB === "yes" && !hosted,
      `Refusing non-local target "${target.hostname}/${database}". Production databases are rejected by default. ` +
      "Use a disposable loopback MongoDB replica set.");
  }
  return { url, database, host: target.host, local, replicaSet: target.searchParams.get("replicaSet") };
}

// Never forward data-loss or reset flags to Prisma.
export function rejectDangerousFlags(argv = process.argv.slice(2)) {
  const banned = argv.filter(arg => /^--(accept-data-loss|force-reset|skip-seed-reset)$/.test(arg));
  assert(banned.length === 0, `Unsupported flag(s): ${banned.join(", ")}. This workflow never accepts data loss or resets databases.`);
}
