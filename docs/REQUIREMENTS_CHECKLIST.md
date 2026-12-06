# Official requirements checklist

Local verification covers the implementation. Publication, the submission video and the instructor substitutions are tracked separately. See [test results](TEST_REPORT.md).

| # | PDF p. | Checklist text | Evidence | Verification | Status |
|---:|---:|---|---|---|---|
| 1 | 2 | MongoDB database, local or hosted (MongoDB cloud or Compass). | MongoDB Atlas and isolated local replica set | Production reads and writes plus local fixture checks | Passed |
| 2 | 2 | A Prisma schema with at least 5 models, including User (with a role field) and your topic's main entities. | prisma/schema.prisma | Count 8 models and inspect the User role | Passed |
| 3 | 2 | At least one one-to-many and one many-to-many relation, for example User → Orders and Order ↔ Products. | prisma/schema.prisma and docs/erd.png | Inspect Company–Internship and InternshipSkill links | Passed |
| 4 | 2 | Migrations committed in prisma/migrations, and a seed script (prisma/seed.ts) that creates an admin account, a normal user and at least 20 records. | prisma/migrations/001-initial-mongodb.prisma, prisma/migrations/README.md and prisma/seed.ts | Validated the baseline and active schema; verified `npm run db:migrate` (drift check, db push, generate, ledger, 17-index verification) on a fresh and repeated isolated run plus a clean seed of 24 internships and 5 accounts. Prisma 6.19.3 Migrate does not support MongoDB | Met by documented MongoDB substitute |
| 5 | 2 | One shared Prisma Client instance (lib/prisma.ts), not a new client per request. | lib/prisma.ts | Inspect the client singleton | Passed |
| 6 | 2 | At least 8 endpoints under app/api/, covering full CRUD (GET list, GET by id, POST, PUT/PATCH, DELETE) for your main entity. | app/api and docs/API.md | Count 12 application handlers and 21 method/path pairs; exercise listing CRUD | Passed |
| 7 | 2 | At least one dynamic endpoint, for example app/api/products/[id]/route.ts. | app/api/internships/[id]/route.ts | Request a published slug and exercise a listing update | Passed |
| 8 | 2 | Correct status codes: 200/201 on success, 400 for invalid input, 401 when not logged in, 403 when logged in but not allowed, 404 when not found, 500 for server errors. | lib/http.ts and tests/internbloom.spec.ts | Exercise expected success and denial status codes; inspect generic 500 mapping | Passed |
| 9 | 2 | A consistent JSON error shape, for example { "error": "Product not found" }. | lib/http.ts | Assert JSON error envelope on protected requests | Passed |
| 10 | 2 | At least one list endpoint with query parameters for search, filter or pagination, for example ?q=shirt&page=2. | app/api/internships/route.ts | Test query filters and page parameter | Passed |
| 11 | 2 | Pages read data directly from the database in Server Components | app/page.tsx and app/companies/page.tsx | Inspect and render direct Prisma reads | Passed |
| 12 | 2 | At least 3 Server Component ('use server') that create, update or delete data from forms | app/actions/mutations.ts | Exercise create, edit, delete and student flows through browser forms | Passed |
| 13 | 2 | Client Components are used only where interactivity is needed. Form feedback uses | components/forms/ActionForm.tsx and components/forms/Field.tsx | Verify controlled inputs, error alerts and pending feedback source | Passed |
| 14 | 2 | loading.tsx and error.tsx for the main data routes. | app/internships, app/companies and dashboard directories | Inspect loading/error boundaries and smoke-test routing | Passed |
| 15 | 3 | Register page that creates a user with a hashed password (bcrypt or argon2). Plain-text passwords mean zero marks for this section. | app/register, components/auth/RegisterForm.tsx and lib/accounts.ts (student and employer sign-up) | Register a student and an employer and verify stored bcrypt hashes | Passed |
| 16 | 3 | Login with email and password (Credentials provider). | auth.ts and app/login | Sign in through Credentials | Passed |
| 17 | 3 | Logout that ends the session and redirects to the home page. | app/actions/session.ts | Use Sign out and verify session redirect | Passed |
| 18 | 3 | Duplicate email, wrong password and empty fields all show clear error messages. | app/login, app/register and tests/internbloom.spec.ts | Exercise incorrect password, duplicate email and missing fields | Passed |
| 19 | 3 | At least 2 roles, for example USER and ADMIN, stored in the database. | Role enum and app workspaces | Verify USER, EMPLOYER and ADMIN with test accounts | Passed |
| 20 | 3 | An admin dashboard (/admin) that only admins can open. | app/admin/layout.tsx and app/admin/page.tsx | Verify admin access and student/employer redirects | Passed |
| 21 | 3 | Ownership checks: a user can view, edit or delete only their own data (orders, bookings, posts). Changing the ID in the URL must not show another user's record. | lib/applications.ts and lib/internships.ts | Exercise cross-student and cross-company denials | Passed |
| 22 | 3 | Every protected Route Handler and Server Action checks the session and role on the server itself. Hiding a button in the UI is not authorisation. | lib/auth.ts and app/actions/mutations.ts | Inspect shared checks and exercise API and UI operations | Passed |
| 23 | 3 | A proxy.ts in the project root (or src/) with a matcher config. | proxy.ts | Inspect path matcher and prod build output | Passed |
| 24 | 3 | Logged-out users opening /dashboard/* or /admin/* are redirected to /login, with a callbackUrl that returns them to the page they wanted after login. | proxy.ts and app/workspace/page.tsx | Verify signed-out redirect and return to saved internships | Passed |
| 25 | 3 | Logged-in users opening /login or /register are redirected to their dashboard. | proxy.ts and app/workspace/page.tsx | Open login/register while signed in | Passed |
| 26 | 3 | Non-admins opening /admin/* are redirected or shown a 403 page. | proxy.ts and app/admin/layout.tsx | Open admin as student and employer | Passed |
| 27 | 3 | The proxy is the first check, not the only one. Authorisation must still happen in each Route Handler and Server Components | lib/auth.ts | Inspect per-entry-point database checks | Passed |
| 28 | 3 | All input is validated | lib/validation.ts and domain modules | Test invalid values, IDs, filters and role escalation limits | Passed |
| 29 | 3 | Secrets (DATABASE_URL, AUTH_SECRET, OAuth keys) live in .env, which is in .gitignore. Commit a .env.example with placeholder values instead. | .env.example and .gitignore | Inspect ignored paths and source package | Passed |
| 30 | 3 | No password hashes or other sensitive fields in API responses. Use Prisma select to choose the fields you return. | lib/auth.ts and API select projections | Assert password hashes absent from API and session | Passed |
| 31 | 3 | Friendly error pages, and no stack traces shown to users. | app/error.tsx and app/global-error.tsx | Inspect friendly generic errors and database-unavailable smoke test | Passed |
| 32 | 3 | OAuth login (+3) | auth.ts and [Release 2 verification](TEST_REPORT.md#release-2-google-oauth-and-provider-enabled-regression) | Production tester confirmed sign-in, logout, redirect and repeat login; Atlas verified a single linked USER without provider tokens | Passed |
| 33 | 3 | A third role with its own pages and permissions (+2) | app/employer and domain scopes | Verify a distinct employer role and company isolation | Passed |
| 34 | 3 | Image upload for records, for example with UploadThing or Cloudinary (+2) | lib/companies.ts and components/dashboard/CompanyEditor.tsx | Verified real uploads, replacements, persistence, validation and company scope | Passed |
| 35 | 3 | An AI feature with the Vercel AI SDK, such as a product Q&A chatbot or smart search over your data (+3) | Optional bonus left out of the selected 10-mark combination | No AI feature requested for implementation | Pending |
| 36 | 3 | Deployed on Vercel with a hosted database, the live link working at grading time (+3) | docs/DEPLOYMENT.md and docs/TEST_REPORT.md | Verified live HTTPS and persistent Atlas reads and writes | Passed |
| 37 | 4 | Full source code. The GitHub/GitLab repo | [Semester repository](https://github.com/alishba-1805/Internbloom-Fullstack) and final product release | Compare the local and remote `main` commit and inspect required files | Passed |
| 38 | 4 | prisma/schema.prisma, the migrations and prisma/seed.ts | prisma/schema.prisma, prisma/seed.ts and prisma/migrations/README.md | Verified `npm run db:migrate` / `db:verify` workflow | Met by documented MongoDB substitute |
| 39 | 4 | .env.example listing every variable the app needs, with placeholder values | .env.example | Compare names with server environment reads | Passed |
| 40 | 4 | docs/erd.png: the final ERD | docs/erd.png and docs/erd.mmd | Visually inspect rendered model names, joins, keys and cardinalities | Passed |
| 41 | 4 | API documentation: an exported Postman/Thunder Client collection, or a table in the README listing each endpoint's method, path, auth required, role, request body and response | docs/API.md and docs/API_COLLECTION.json | Load with Postman Collection SDK and match code routes | Passed |
| 42 | 4 | Group number, topic, and each member's name and roll number | README.md | Check group 41, Topic 48 and member information | Passed |
| 43 | 4 | Setup steps: npm install, copy .env.example to .env, npx prisma migrate dev, npx prisma db seed, npm run dev | README.md and prisma/migrations/README.md | Setup uses `npm run db:migrate` in place of unsupported `migrate dev`; verified from a fresh database | Met by documented MongoDB substitute |
| 44 | 4 | Test logins for each role, for example admin@test.com / Admin@123 and user@test.com / User@123 | README.md and prisma/seed.ts | Sign in with all three roles locally | Passed |
| 45 | 4 | A table of routes and endpoints showing which are public, which need login, and which are admin-only | README.md and docs/API.md | Cross-check route and method access against the build | Passed |
| 46 | 4 | A contribution table showing who built what | README.md | Complete team participation and record actual contributions | Pending |
| 47 | 4 | Links to the video, the live deployment (if claimed) and the repo | README.md and docs/DEPLOYMENT.md | Add publication, deployment and video links when they exist | Pending |
| 48 | 4 | AI tools used, if any, and what for | README.md | Check the factual tools acknowledgement | Passed |

## Submission and demonstration milestones

| PDF p. | Requirement | Evidence | Verification | Status |
|---:|---|---|---|---|
| 4 | One correctly named final ZIP submitted by the leader | Local candidate archive | Fresh extraction and build, then portal filename and roll-number casing review | Pending |
| 4 | 12–15 minute MP4, at least 720p, all three members speak | [Demo guide](DEMO_GUIDE.md) | Record the actual demo and verify portal or Drive access | Pending |
| 4 | Show the database and hashed passwords in Prisma Studio | Studio bundled with Prisma 6.19.3 | Browser verified collection reads, user bcrypt fields and InternshipSkill references. Record these in the video. | Passed |
| 5 | Original work and explainable AI assistance | [Viva guide](VIVA_GUIDE.md) and README disclosure | Review the code with every member | Pending |

The selected bonus set totals +10 available marks. The employer role (+2), Cloudinary (+2), Google OAuth (+3), and Vercel with MongoDB Atlas (+3) have production evidence. The AI option is unselected. CV import is an additional product feature using local document parsing and is outside the bonus calculation.
