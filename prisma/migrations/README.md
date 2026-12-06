# MongoDB schema evolution

[001-initial-mongodb.prisma](001-initial-mongodb.prisma) is the immutable Prisma 6.19.3 baseline for the eight collection models, relations, and index definitions. [schema.prisma](../schema.prisma) is the active source. The baseline is a Prisma schema snapshot that can be validated and applied on a fresh MongoDB database.

Prisma Migrate 6 does not support MongoDB. `prisma db push` applies the schema and indexes without creating a SQL migration history. Instructor confirmation of the substitution is pending. [Official Prisma Migrate limitations](https://www.prisma.io/docs/orm/v6/prisma-migrate/understanding-prisma-migrate/limitations-and-known-issues)

## Reproduce schema and demo data

Use Node.js 24, the pinned dependencies, and a dedicated MongoDB replica-set database. Work on a disposable local replica set with the database named `internbloom_test` for verification. Set the loopback `DATABASE_URL` and a synthetic `DEMO_ACCOUNT_PASSWORD` in your shell or a private environment file. Check the host and database before each write.

```sh
npm ci
npx prisma validate --schema prisma/migrations/001-initial-mongodb.prisma
npx prisma validate
npx prisma generate
npx prisma db push
npx prisma db seed
node prisma/migrations/verify-local.mjs
```

The verifier uses the same shell `DATABASE_URL`. If the connection is set in an ignored file, run `node --env-file=.env prisma/migrations/verify-local.mjs`. The verifier accepts loopback `internbloom_test` only and performs read-only checks of the indexes, seed counts and bcrypt hash formats. It prints no passwords or hashes. Use `npx prisma studio --hostname 127.0.0.1` to demonstrate the records in the bundled Prisma 6.19.3 Studio. Run the seed only for a dedicated fictional demo database.

## Make a later schema change

1. Update the active schema, add a numbered snapshot and note the intended collection, index or data changes. Leave older snapshots intact.
2. Back up the target and rehearse against a copy. Add an explicit, repeatable data script if existing records require a backfill. Clear duplicates on the copy before adding a unique index.
3. Run validation, generation and `db push` on the copy and check its data and indexes. Review any warning about data loss before applying approved changes to the intended database. Deployments generate the client and build the app. They do not run schema writes or reseed Atlas.
