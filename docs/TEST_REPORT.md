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

The executable suite is [tests/internbloom.spec.ts](../tests/internbloom.spec.ts). All eight browser and API tests passed, plus the CV import test. Re-run against a production build on 2026-12-06 for the employer onboarding update.

1. Public pages, published visibility, slug details, filters and pagination.
2. Registration validation, duplicate email, bcrypt storage, session contents, safe profile updates, signed-out 401, role-based 403 and cross-student 404 without a data change.
3. Employer self-registration: tampered `role`, `companyId` and `accountType: admin` rejected with no record created; invalid inputs rejected; duplicate email and duplicate company name return 409 with no orphan user or company; the employer's user and company are linked, the bcrypt hash is stored, the employer cannot reach admin routes, change role or company, edit another company, publish, or touch another company's listings and applicants; a browser run chooses the employer type, registers, signs in and lands on `/employer`. The test deletes only its own synthetic records.
4. Internship CRUD, company management, moderation and cross-employer reads and writes.
5. Bookmark uniqueness, parallel application requests, prohibited transitions, fresh sign-in persistence, withdrawal, and denial for expired or closed listings.
6. Public and student pages, mobile keyboard navigation, registration, login and logout feedback, safe callbacks and profile saving.
7. Create, update and delete internship forms, including cancellation and confirmation.
8. Browser bookmark and application submission, employer review, refreshed student status and confirmed withdrawal.

To repeat the tests, configure the local replica set and use `mongodb://127.0.0.1:27841/internbloom_test?replicaSet=internbloom-local` as the server’s `DATABASE_URL`. Verify that database is isolated before running `npx prisma db push` and `npx prisma db seed`. Start the app at the origin set by `AUTH_URL`, install Playwright Chromium with `npx playwright install chromium`, or set `PLAYWRIGHT_CHANNEL=chrome` to use installed Chrome, then run `npx playwright test`. A custom demo password must also be set in the Playwright process as `DEMO_ACCOUNT_PASSWORD`. Test records are synthetic and kept only in the isolated database.

## Dependency findings

The Release 1 audit reports four high-severity entries in the Prisma CLI configuration tree (`prisma`, `@prisma/config`, `deepmerge-ts` 7.1.5 and `effect` 3.21.0). They also appear with `npm audit --omit=dev` because npm follows the Prisma Client peer link to the CLI. The application imports Prisma Client, while the affected configuration packages serve the CLI used for client generation, schema setup and Studio. The full audit also reports a low-severity development-only `minimatch` entry. The compatibility and presentation audit resolved the Effect and minimatch findings, as noted below. [Prisma release status](https://www.prisma.io/docs/orm/release-status) · [deepmerge-ts advisory](https://github.com/advisories/GHSA-ggr8-5vv4-36mx) · [Effect advisory](https://github.com/advisories/GHSA-7589-6fvf-x4pw) · [minimatch advisory](https://github.com/advisories/GHSA-3924-r96c-gp9w)

The Prisma 7 upgrade proposed by npm would remove MongoDB support. Prisma 8’s MongoDB connector is in Early Access. The baseline retains the tested Prisma 6.19.3 connector and Studio workflow. Run the Prisma CLI with the repository’s trusted configuration in controlled setup and build environments. [Prisma release status](https://www.prisma.io/docs/orm/release-status)

The compatibility audit keeps Prisma CLI and Client at 6.19.3. The scoped overrides use Effect 3.22.1 under `@prisma/config` and minimatch 11.0.10 under the TypeScript ESLint parser. Full and `--omit=dev` audits each report three high entries that trace to one remaining advisory in `deepmerge-ts` 7.1.5 in the Prisma CLI configuration chain. npm follows Prisma Client’s peer link to the CLI even when development dependencies are omitted. The application does not import `deepmerge-ts`. The fixed version requires a breaking major upgrade of a Prisma configuration dependency and is unresolved in the supported MongoDB workflow. [Upstream advisory](https://github.com/advisories/GHSA-ggr8-5vv4-36mx)

A fresh and separate loopback replica set passed validation of both the baseline snapshot and active schema, Prisma Client generation, `db push` and one initial seed. The read-only verifier checked all eight collections, 17 declared secondary indexes, 24 internships, 76 skill joins and hashed synthetic users for each role. The verified production Atlas database was not used for schema setup or seeding.

## Release 1 checks

The first GitHub milestone reuses the seven browser/API tests and 52 dashboard viewport checks from the candidate verification. Its application, tests, schema and dependency files match that candidate. The milestone reruns lint, TypeScript, production build and Git’s whitespace check, and checks the staged file list for required assets and private artifacts.

## Release 2 Atlas verification

The existing production build ran at `http://localhost:3000` with the ignored hosted configuration applied explicitly to the process. The TLS connection authenticated with `readWrite` scoped to the semester database. The database was empty before Prisma 6.19.3 applied the schema and indexes. The schema push completed without a data-loss override. The final seed had 8 companies, 24 internships, 53 skills, 76 skill links, 5 users, 4 applications, and 4 saved internships. Database checks verified the relationship joins, unique indexes, seeded roles and bcrypt password comparisons.

Hosted browser and API checks covered public browsing and filtering, five Credentials accounts, registration and duplicate email, wrong-password handling, logout and sign-in again, proxy redirects, the three dashboards, internship CRUD and moderation, employer and student ownership, API 401/403/404, application and bookmark persistence, and withdrawal. The database confirmed that denied writes left the protected records intact. Campaign fixtures were removed by exact identifiers while the baseline demonstration records were preserved. The hosted application detail layout passed at 375, 768, 1280 and 1440 px.

The rendered pages passed 36 mobile and desktop checks at 375 and 1440 px, including the public catalog, authentication, three workspaces, and an admin form. Mobile menu navigation worked with the keyboard under reduced motion. The existing UI was retained.

Lint, TypeScript, the hosted-environment production build and the Git whitespace check passed during this milestone. The original local replica set remained separate and was verified writable with its 24 internships.

## Release 2 Cloudinary verification

The Atlas-backed app completed a real PNG upload as admin and JPEG and WebP replacements as an assigned employer. Cloudinary stored re-encoded WebP assets, Atlas stored the delivery URLs and public IDs, replaced assets were removed, and the public company page rendered the final logo after refresh. Invalid image content and a file over 2 MB returned form feedback and left the company record unchanged. Pending and success feedback appeared during valid uploads.

The unrelated employer received a 404 from the shared company ownership guard and could not open the admin company editor. The denial left the company and logo unchanged. The checked browser responses contained no Cloudinary credentials. The test-only company, user and cloud assets were removed.

## Release 2 Google OAuth and provider-enabled regression

The live Google consent flow returned to the exact localhost callback using the Web client in Testing mode. Atlas had no Google identities before the test. The callback created a student `USER` and one provider account, and a second sign-in reused both records. Both test sessions signed out and the protected profile returned 401 afterward.

The OAuth student received 403 from the admin API, a profile update could not elevate its role, and a Credentials registration for the same address returned 409. The stored Google user had no password hash. The checked session and profile responses excluded provider tokens and hashes, and the Atlas provider account held the identity reference without tokens. The same-email account-linking setting remains disabled. The isolated browser profile was closed and removed after verification.

Credentials sign-in still worked for all three roles with Google and Cloudinary enabled. The public pages and three dashboards passed 44 page and viewport checks at 375, 768, 1280 and 1440 px. The Google button and company upload form rendered as expected. No overflow, browser exceptions, or private configuration values appeared in the checked responses. The rendered review supported keeping the existing UI.

Lint, TypeScript, the production build with both integrations enabled, and Git whitespace checks passed. Application code, schema, and dependencies match Release 1.

## Release 2 visual refresh

The updated production build ran locally with the existing Atlas configuration. Chrome passed 76 layout checks across 19 route and role combinations at 375, 768, 1280 and 1440 px. The screenshot review covered the homepage, signup, login and all three dashboard overviews. Checks covered horizontal overflow, the split authentication layout, artwork loading, keyboard navigation, visible focus and reduced motion.

The signup and login forms passed password mismatch, new account creation, wrong-password feedback, valid Credentials sign-in and logout. Student, employer and admin Credentials sessions still loaded their own workspaces, and the student session still received 403 from the admin API. The temporary signup record was removed. The Google sign-in button and company upload form still render. Provider behavior is covered by the earlier live checks above.

Lint, TypeScript, the production build and Git whitespace checks passed. Dependencies and provider code were unchanged.

## Career Universe visual approval

Chrome checked 24 routes at 375, 390, 768, 1024, 1280, 1440 and 1920 px, for 168 page and viewport checks on the Atlas-backed preview. Two rendered reviews covered the homepage, catalogue, internship and company details, authentication pages and all three dashboards. The final screenshots and motion recording live under the ignored local `playwright-report/career-universe/` directory.

Browser interaction checks covered pointer rotation of the perspective scene, scroll-linked journey progress, the touch and reduced-motion fallbacks, keyboard navigation and focus, homepage search, sort and filter removal, and guest API access. Both Google buttons initiated the official authorization request with the expected localhost callback. The signed-in employer company editor still showed the upload control. Earlier live Google sign-in and Cloudinary upload results remain the end-to-end provider evidence.

All seven existing regression tests passed on the isolated local MongoDB fixture. They covered Credentials registration and authentication, role and ownership scopes, internship management and moderation, company management, bookmark and application persistence, applicant review and withdrawal. The authentication test also verified the password show and hide controls. The three dashboard overviews and the blank application form passed 28 additional checks after the final layout correction. Campaign-created synthetic records were removed from the isolated test database by matching their fixture identities. Lint, TypeScript, production build and Git whitespace checks passed.

Two unthrottled Chrome samples of the Atlas-backed homepage measured LCP of 3.34 s at 390 px and 0.76 s at 1440 px, with TTFB of 2.58 s and 0.49 s respectively. Both samples recorded zero CLS. Homepage JavaScript transferred about 152 KB and the optimized hero transferred about 10 KB and 32 KB respectively. These are local samples, and the first and second loads had different server response times. No Lighthouse score or production Web Vitals are reported.

## Release 2 publication checks

The final pass reduced headline size, matched the shared sprout mark to the magenta palette, and compacted both authentication forms. The original gateway, database-backed field links, and scroll timeline remain in place. Both Credentials and Google controls fit in a 1366 × 768 viewport. The Google button uses the official pre-approved dark artwork and invokes the existing Auth.js action.

Chrome passed 36 focused page and viewport checks at 375, 768, 1366, 1440, and 1920 px, with additional visual checks of the catalogue, public details, About, and the custom 404. Focused tests covered search, field links, sort, keyboard focus, pointer response, scroll progress, reduced motion, registration, Credentials, password visibility and access denials. Both branded buttons issued the expected Google authorization request with the localhost callback. The earlier end-to-end Google and Cloudinary tests and seven isolated functional regressions remain part of the release evidence. Lint, TypeScript, the production build, and Git whitespace checks passed.

In three unthrottled 390 px Chrome runs, mobile LCP was 0.71–1.20 s (median 0.94 s), with server time to first byte of 0.36–0.58 s. The 1440 px sample measured 0.98 s LCP and 0.47 s time to first byte. CLS was zero in all four runs. The responsive hero transferred about 10 KB on mobile and 32 KB on desktop. These local samples used the Atlas-backed preview and do not represent production field data.

## Production verification

Release 2 commit `a058e3c6d3d13d4b0770044f6ecc47c44f8ac81d` was deployed in the dedicated Vercel Hobby project using Node.js 24 and the Mumbai function region. Public HTTPS pages rendered at 375 and 1366 px. The public catalogue read Atlas, and controlled synthetic writes exercised registration, Credentials, applications, bookmarks, and moderation. API checks verified 401 for signed-out access, 403 for a student calling an admin endpoint, and 404 for records outside student and employer ownership. The existing Atlas policy allowed the deployment and was left unchanged. [Live deployment](https://internbloom-fullstack.vercel.app)

Production Cloudinary accepted a synthetic PNG, rejected invalid image content, persisted the resulting logo in Atlas, and rendered it after refresh. Employer denial and the unchanged company record were verified. Campaign fixtures and the test image were removed. The deployed Google provider advertises the canonical HTTPS callback. The tester reported returning to the student workspace. A production Atlas read confirmed one Google identity linked to a USER without stored provider tokens. The tester subsequently confirmed logout, the protected-dashboard redirect and repeat sign-in. A second read confirmed that the same production database still contains one Google identity linked to a USER, without provider tokens.

## Academic candidate verification

Read all five pages of the semester brief and checked each requirement against the implementation. The MongoDB migration substitution still needs instructor confirmation. Prisma Studio 6.19.3 was verified in the previous campaign. The video, confirmed individual contributions and portal submission remain academic tasks.

The two focused local browser tests passed against the existing isolated fixture. CV coverage included labelled PDF, partial and ambiguous DOCX, blank and malformed PDF, executable signature, DOCX macro entry, over-limit size, cross-origin requests and role denials. A student reviewed selected fields, corrected one suggestion, saved and reloaded the profile, and saw the saved value in the application form. No schema change or reseed was required. The unaffected production CRUD, roles, bookmarks and Cloudinary checks remain in the release evidence.

Chrome passed 43 targeted renders at 375, 768, 1366 and 1440 px. The checks covered the student journey, catalog placement, both auth pages, student profile, three workspaces, profile and company details, contact and policy pages, pointer response and reduced-motion behavior. Lint, TypeScript, production build and Git whitespace checks passed. The final source package is a submission candidate until the video link is included.

The recorded submission video is pending.

## Final compliance and layout verification

The final layout passed 65 rendered checks across public pages, authentication and the three workspaces at 375, 768, 1024, 1366, 1440 and 1920 px. The catalogue used two columns from 768 through 1440 px and three at 1920 px. Search, sorting, filter resets, mobile navigation, reduced motion and hover without layout shift were checked.

Three focused Playwright tests passed against the isolated local database. They covered public routes and search contracts, Credentials login and repeat logout, protected redirects, and CV preview, persistence and role isolation. A repeat-logout failure exposed session cookies being reissued by the proxy. Page-level proxy checks now read the session without refreshing its cookie, and the test confirms that the profile API returns 401 after logout. Lint, TypeScript, the production build and Git whitespace checks passed.

## UX proportions evidence

Representative before and after screenshots (Companies, About, sign-in, registration chooser and employer form at 1366 px, plus mobile) are in [docs/media/ux](media/ux). The internship discovery page was compared against a build of the previous commit at 375, 768, 1366 and 1920 px: the page body is pixel-identical, and the only differing pixels (59) are in the shared header's Create account button. No page scrolls horizontally at any tested width.
