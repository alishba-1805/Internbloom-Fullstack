// Executable MongoDB schema evolution workflow (Prisma 6 Migrate does not support MongoDB).
// baseline check -> validate -> db push (no data loss) -> generate -> ledger -> verify
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { MongoClient } from "mongodb";
import { rejectDangerousFlags, resolveTarget } from "./db-guard.mjs";

const argv = process.argv.slice(2);
rejectDangerousFlags(argv);
const target = resolveTarget(argv);
const dir = "prisma/migrations";
const normalise = text => text.replace(/\/\/.*$/gm, "").replace(/\s+/g, " ").trim();
const sha = text => createHash("sha256").update(normalise(text)).digest("hex");

const snapshots = readdirSync(dir).filter(name => /^\d{3}-[\w-]+\.prisma$/.test(name)).sort();
assert(snapshots.length > 0, "No versioned schema snapshot found in prisma/migrations.");
const latest = snapshots.at(-1);
const latestHash = sha(readFileSync(`${dir}/${latest}`, "utf8"));
const activeHash = sha(readFileSync("prisma/schema.prisma", "utf8"));
if (latestHash !== activeHash) {
  console.error(`Schema drift: prisma/schema.prisma differs from ${latest}.\n` +
    `Add a new numbered snapshot (e.g. ${String(snapshots.length + 1).padStart(3, "0")}-describe-change.prisma) ` +
    "that equals the active schema, document it in prisma/migrations/README.md, then rerun.");
  process.exit(2);
}

const npx = process.platform === "win32" ? "npx.cmd" : "npx";
function run(label, args, { tolerate } = {}) {
  console.log(`
> ${label}`);
  const result = spawnSync(npx, args, { stdio: "inherit", env: process.env, shell: process.platform === "win32" });
  if (result.status !== 0) {
    if (tolerate?.()) return;
    console.error(`Step failed: ${label}`);
    process.exit(result.status ?? 1);
  }
}

// On Windows a running Next.js/Prisma process can lock the query engine file (EPERM). Accept that only
// when the already generated client was built from exactly the active schema.
function generatedClientCurrent() {
  try {
    const ok = sha(readFileSync("node_modules/.prisma/client/schema.prisma", "utf8")) === activeHash;
    if (ok) console.warn("Engine file is locked by a running process; the generated client already matches the active schema.");
    return ok;
  } catch { return false; }
}

console.log(`Target: ${target.host}/${target.database}  Baseline: ${latest} (${latestHash.slice(0, 12)})`);
for (const file of snapshots) run(`validate ${file}`, ["prisma", "validate", "--schema", `${dir}/${file}`]);
run("validate active schema", ["prisma", "validate"]);
run("prisma db push (data loss is never accepted)", ["prisma", "db", "push", "--skip-generate"]);
run("prisma generate", ["prisma", "generate"], { tolerate: generatedClientCurrent });

const client = new MongoClient(target.url, { serverSelectionTimeoutMS: 8000 });
try {
  await client.connect();
  const ledger = client.db().collection("_schema_migrations");
  const prior = await ledger.findOne({ _id: latest });
  await ledger.updateOne({ _id: latest },
    { $set: { sha256: latestHash, lastAppliedAt: new Date() }, $setOnInsert: { firstAppliedAt: new Date() } }, { upsert: true });
  console.log(prior ? `\nLedger: ${latest} already recorded; schema re-applied idempotently.` : `\nLedger: recorded ${latest}.`);
} finally {
  await client.close();
}
run("verify collections and indexes", ["node", "scripts/db-verify.mjs", ...argv]);
console.log("\nSchema workflow complete. Existing records were not modified.");
