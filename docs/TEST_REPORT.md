# Verification report

Local verification used Windows 11, Node.js 24.11.0, npm 11.6.1, MongoDB 9.0 on a loopback replica set, and Chrome through Playwright. Demo data lived in `internbloom_fullstack`; API and browser mutations used `internbloom_test`. The test suite verifies the server’s admin fixture ID against the isolated database before writing.

| Check | Result |
|---|---|
| Dependency install and lockfile | Installed from npm with exact core package versions. |
| Prisma validation and generation | Passed with CLI and Client 6.19.3. |
| MongoDB collections and indexes | `db push` created eight collections and the defined indexes without accepting data loss. |
| Seed repeatability | Two initial runs produced the same totals: eight companies, 24 internships, 53 skills, five users, four applications and four bookmarks. Existing demo passwords and applications were retained. |
| Relation data | Prisma Studio opened the database, displayed the seeded collections and read InternshipSkill references. |
| Password storage | A synthetic registration stored a bcrypt cost-12 hash. The exact Prisma Studio build also read the hash fields on synthetic users. No values were exported. |
| Lint and TypeScript | Passed. |
| Production build and start | Next.js 16.4.6 compiled and started on localhost against the isolated test database. |
| API collection | The Postman Collection SDK parsed 29 requests and mapped all 20 unique method/path pairs to actual Route Handler exports. |
| Responsive pages | Public and login/registration pages rendered without document overflow at 375, 768, 1280 and 1440 px. The clean seed was also checked across 52 dashboard route and viewport combinations with no page overflow, failed loaded images or browser page exceptions. Evidence was captured from the clean seeded build. |
| Database unavailable | An isolated production instance using an unreachable local database returned generic 500 JSON. The internship page rendered its recovery message and retry button. |
| Clean extraction | ZIP file integrity and extracted source hashes passed. The extracted app ran `npm ci`, Prisma validation/generation, `db push` and two seed runs on an empty second replica set, then lint, TypeScript and build. Both its production and development servers returned the seeded home page and an API list of 21 open internships. |

## Tests

The executable suite is [tests/internbloom.spec.ts](../tests/internbloom.spec.ts). All seven browser and API tests passed.

1. Public pages, published visibility, slug details, filters and pagination.
2. Registration validation, duplicate email, bcrypt storage, session contents, safe profile updates, signed-out 401, role-based 403 and cross-student 404 without a data change.
3. Internship CRUD, company management, moderation and cross-employer reads and writes.
4. Bookmark uniqueness, parallel application requests, prohibited transitions, fresh sign-in persistence, withdrawal, and denial for expired or closed listings.
5. Public and student pages, mobile keyboard navigation, registration, login and logout feedback, safe callbacks and profile saving.
6. Create, update and delete internship forms, including cancellation and confirmation.
7. Browser bookmark and application submission, employer review, refreshed student status and confirmed withdrawal.

To repeat the tests, configure the local replica set and use `mongodb://127.0.0.1:27841/internbloom_test?replicaSet=internbloom-local` as the server’s `DATABASE_URL`. Verify that database is isolated before running `npx prisma db push` and `npx prisma db seed`. Start the app at the origin set by `AUTH_URL`, install Playwright Chromium with `npx playwright install chromium`, or set `PLAYWRIGHT_CHANNEL=chrome` to use installed Chrome, then run `npx playwright test`. A custom demo password must also be set in the Playwright process as `DEMO_ACCOUNT_PASSWORD`. Test records are synthetic and kept only in the isolated database.

## Dependency findings

The Release 1 audit reports four high-severity entries in the Prisma CLI configuration tree (`prisma`, `@prisma/config`, `deepmerge-ts` 7.1.5 and `effect` 3.21.0). They also appear with `npm audit --omit=dev` because npm follows the Prisma Client peer link to the CLI. The application imports Prisma Client, while the affected configuration packages serve the CLI used for client generation, schema setup and Studio. The full audit also reports a low-severity development-only `minimatch` entry. Assess a scoped tooling patch in the hosted integration milestone. [Prisma release status](https://www.prisma.io/docs/orm/release-status) · [deepmerge-ts advisory](https://github.com/advisories/GHSA-ggr8-5vv4-36mx) · [Effect advisory](https://github.com/advisories/GHSA-7589-6fvf-x4pw) · [minimatch advisory](https://github.com/advisories/GHSA-3924-r96c-gp9w)

The Prisma 7 upgrade proposed by npm would remove MongoDB support. Prisma 8’s MongoDB connector is in Early Access. The baseline retains the tested Prisma 6.19.3 connector and Studio workflow. Run the Prisma CLI with the repository’s trusted configuration in controlled setup and build environments. [Prisma release status](https://www.prisma.io/docs/orm/release-status)

## Release 1 checks

The first GitHub milestone reuses the seven browser/API tests and 52 dashboard viewport checks from the candidate verification. Its application, tests, schema and dependency files match that candidate. The milestone reruns lint, TypeScript, production build and Git’s whitespace check, and checks the staged file list for required assets and private artifacts.

## Pending external checks

Actual Google OAuth and Cloudinary traffic require project credentials. Public Vercel/Atlas integration and the recorded submission video also remain pending. The local role workflows do not depend on those services.
