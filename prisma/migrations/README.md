# MongoDB schema evolution

The authoritative collection and index definitions are in [schema.prisma](../schema.prisma). Prisma Migrate does not support the Prisma 6 MongoDB connector. Keep schema changes in Git and use the following commands against the intended project database. [Prisma MongoDB connector](https://www.prisma.io/docs/orm/v6/overview/databases/mongodb)

```sh
npx prisma validate
npx prisma generate
npx prisma db push
npx prisma db seed
```

Run the seed only for a dedicated fictional demo database. Inspect the target host and database name before applying changes. For later changes, back up existing records, test with a copy, resolve duplicates before adding unique indexes, and add a versioned data script if existing documents need a backfill. Review any potential data loss before proceeding.

| Schema version | Change | Existing data |
|---|---|---|
| 001 | Initial role, company, internship, application, skill, saved-listing and OAuth account collections with indexes | The Assignment 3 frontend held mock records. The seed imports those records by slug and creates synthetic users. |
