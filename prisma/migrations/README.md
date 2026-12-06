# MongoDB schema evolution

[001-initial-mongodb.prisma](001-initial-mongodb.prisma) is the immutable Prisma 6.19.3 baseline for the eight collection models, relations, and index definitions. [schema.prisma](../schema.prisma) is the active source. The baseline is a Prisma schema snapshot that can be validated and applied on a fresh MongoDB database.

Prisma Migrate does not support MongoDB in Prisma 6.19.3, so `prisma migrate dev` cannot be used and no Prisma-generated migration files exist. The supported MongoDB workflow is [`prisma db push`](https://www.prisma.io/docs/orm/prisma-migrate/workflows/prototyping-your-schema); see the [MongoDB connector](https://www.prisma.io/docs/orm/overview/databases/mongodb) and [Migrate limitations](https://www.prisma.io/docs/orm/v6/prisma-migrate/understanding-prisma-migrate/limitations-and-known-issues). `npm run db:migrate` is the project's executable, version-controlled equivalent.

## Commands

| Script | Purpose |
| --- | --- |
| `npm run db:migrate` | Check the newest numbered snapshot equals `schema.prisma` (exit 2 on drift), validate every snapshot, `prisma db push` (never `--accept-data-loss` or reset; those flags are rejected), `prisma generate`, write a `_schema_migrations` ledger entry, then verify. Idempotent; existing records are untouched. |
| `npm run db:verify` | Read-only check of all eight collections and 17 indexes. Add `-- --seeded` to also check synthetic seed counts and bcrypt hashes. |
| `npm run db:seed` | `prisma db seed` (fictional demo data only). |
| `npm run db:studio` | Prisma Studio on 127.0.0.1. |

Safety: both scripts refuse any target that is not a loopback `mongodb://` host, and always refuse when `VERCEL` or `NODE_ENV=production` is set. Atlas (`mongodb+srv`) is therefore rejected. Deployments never run schema writes or seeds against Atlas.

## Reproduce schema and demo data

Use Node.js 24, the pinned dependencies and a disposable local MongoDB replica set (see the README for `mongod --replSet`). Set a loopback `DATABASE_URL` such as `mongodb://127.0.0.1:27841/internbloom_test?replicaSet=internbloom-local` and a synthetic `DEMO_ACCOUNT_PASSWORD` in `.env` or the shell.

```sh
npm ci
npm run db:migrate
npx prisma db seed
npm run db:verify -- --seeded
npm run db:studio
```

Tested on a fresh local database: initialization created all collections and indexes, seeding produced 24 internships and 5 hashed accounts, and repeating `db:migrate` and the seed left an extra sentinel record intact.

## Make a later schema change

1. Edit `prisma/schema.prisma`, then add the next numbered snapshot (for example `002-add-field.prisma`) that equals it. Leave older snapshots intact and describe the collection, index or data change below the table in this file.
2. Back up the target and rehearse on a local copy. Add an explicit, repeatable data script if existing records need a backfill. Clear duplicates before adding a unique index.
3. Run `npm run db:migrate` on the copy and inspect data and indexes. `db push` stops on warnings about data loss; resolve them with a deliberate data step rather than accepting loss.
