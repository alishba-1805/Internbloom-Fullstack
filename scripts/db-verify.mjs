import assert from "node:assert/strict";
import { MongoClient } from "mongodb";
import { resolveTarget } from "./db-guard.mjs";

// Read-only: collections, indexes and (with --seeded) synthetic seed data. Refuses non-local targets.
const argv = process.argv.slice(2);
const { url, database, replicaSet } = resolveTarget(argv);

const expected = {
  User: [{ fields: ["email"], unique: true }, { fields: ["companyId", "role"] }],
  Account: [{ fields: ["provider", "providerAccountId"], unique: true }, { fields: ["userId"] }],
  Company: [{ fields: ["slug"], unique: true }],
  Internship: [
    { fields: ["slug"], unique: true },
    { fields: ["companyId", "publicationStatus"] },
    { fields: ["publicationStatus", "deadline"] },
    { fields: ["publicationStatus", "field", "location", "workMode"] },
  ],
  Skill: [{ fields: ["key"], unique: true }],
  InternshipSkill: [{ fields: ["internshipId", "skillId"], unique: true }, { fields: ["skillId"] }],
  Application: [{ fields: ["userId", "internshipId"], unique: true }, { fields: ["internshipId", "status"] }, { fields: ["userId", "submittedAt"] }],
  SavedInternship: [{ fields: ["userId", "internshipId"], unique: true }, { fields: ["internshipId"] }],
};

const client = new MongoClient(url, { serverSelectionTimeoutMS: 6000 });
try {
  await client.connect();
  const db = client.db();
  const check = await db.command({ hello: 1 });
  if (replicaSet) assert.equal(check.setName, replicaSet);
  const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map(c => c.name));
  for (const name of Object.keys(expected)) assert(existing.has(name), `Missing collection ${name} in ${database}`);
  for (const [collection, checks] of Object.entries(expected)) {
    const indexes = await db.collection(collection).indexes();
    for (const { fields, unique = false } of checks) {
      assert(indexes.some(index => Object.entries(index.key).every(([key, order], i) =>
        key === fields[i] && order === 1) && Object.keys(index.key).length === fields.length &&
        Boolean(index.unique) === unique), `Missing expected index for ${collection} (${fields.join(", ")})`);
    }
  }
  const counts = Object.fromEntries(await Promise.all(
    Object.keys(expected).map(async name => [name, await db.collection(name).countDocuments()]),
  ));
  if (argv.includes("--seeded")) {
    assert(counts.Internship >= 20 && counts.InternshipSkill > 0 && counts.Application > 0);
    for (const role of ["USER", "EMPLOYER", "ADMIN"]) {
      assert(await db.collection("User").countDocuments({ role, passwordHash: /^\$2[aby]\$/ }) > 0,
        `Missing hashed synthetic account for ${role}`);
    }
  }
  console.log(`MongoDB collections and indexes verified${argv.includes("--seeded") ? " with synthetic seed" : ""}.`, counts);
} finally {
  await client.close();
}
