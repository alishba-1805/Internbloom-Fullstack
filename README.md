<p align="center"><img src="app/icon.svg" width="72" height="72" alt="InternBloom sprout"></p>

<h1 align="center">InternBloom</h1>
<p align="center">A full-stack internship portal for university students.</p>
<p align="center"><a href="https://internbloom-fullstack.vercel.app"><strong>Live website</strong></a> · <a href="https://github.com/alishba-1805/Internbloom-Fullstack"><strong>Source repository</strong></a> · <a href="docs/API.md">API reference</a></p>
<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-17111e" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React-19-251829" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-typed-3a2c40" alt="TypeScript">
  <img src="https://img.shields.io/badge/MongoDB-Prisma%206.19.3-8c3f71" alt="MongoDB with Prisma 6.19.3">
</p>

![InternBloom’s magenta glass career gateway](public/images/career-universe.webp)

InternBloom gives students a place to discover internships, save openings, and follow their applications. Employers review submissions for their own company, and administrators moderate listings and assign employer access. The live site uses fictional demonstration records and is an independent academic project.

**CS4032 Web Programming · Group 41 · Topic 48 · Internship Portal for Students**

## Explore the product

<table>
<tr>
<td width="50%"><img src="docs/media/home.webp" alt="InternBloom homepage with the Career Universe gateway"></td>
<td width="50%"><img src="docs/media/discovery.webp" alt="Internship discovery with its filter sidebar and spacious role cards"></td>
</tr>
<tr><td>Career Universe homepage</td><td>Search and discovery</td></tr>
</table>

| Workspace | What you can do |
|---|---|
| **Student** | Build a profile, review CV suggestions, search and bookmark internships, apply, follow application status, and withdraw eligible applications. |
| **Employer** | Register a company from the public sign-up page (or be assigned one by an administrator), maintain its profile and logo, manage its listings, submit drafts for moderation, and review its applicants. |
| **Administrator** | Oversee internships, companies, students and applications. Assign employers and publish moderated listings. |

**CV-assisted profile.** Students can preview suggestions from a text-based PDF or DOCX up to 2 MB. Explicitly labelled name, university, degree and semester are copied into the editable form only when selected. The profile changes on **Save profile**. The raw file is not stored or sent to an external AI service. Applications use the saved profile and keep a submission-time snapshot.

**Career Universe.** The homepage combines a pointer-responsive, six-faced CSS 3D cube with live career-field links and a scroll-linked student journey. Shared decorative geometry respects reduced motion and stays outside pointer and keyboard interactions.

## Architecture

Next.js App Router serves public pages, three protected workspaces, JSON Route Handlers and form Server Actions. Server Components read MongoDB through one shared Prisma Client. Auth.js verifies Credentials or Google sign-in and manages JWT sessions. The Proxy gates private routes, while handlers and mutations check the current database role and record ownership.

The eight models cover accounts, companies, internships, skills, bookmarks and applications. Company-to-internship is one-to-many, and `InternshipSkill` joins internships and skills. [Architecture](docs/architecture.md) · [Prisma schema](prisma/schema.prisma)

![InternBloom entity relationship diagram](docs/erd.png)

## Local setup

Use **Node.js 24**, **npm**, and a MongoDB replica set. Tailwind handles styling, bcrypt hashes Credentials passwords, and Cloudinary stores approved company logos.

1. Install the locked dependencies with `npm ci`. Copy [`.env.example`](.env.example) to `.env`.
2. Set `DATABASE_URL` to a dedicated local database, set `AUTH_URL=http://localhost:3000`, and generate a private `AUTH_SECRET`. For local demo seeding, set `DEMO_ACCOUNT_PASSWORD` to the synthetic password below.
3. If starting a local MongoDB process, create a data directory such as `.local-mongo` and run `mongod --replSet internbloom-local --port 27841 --bind_ip 127.0.0.1 --dbpath .local-mongo`. In another shell, run `node tests/setup-local-db.mjs` to initialize it.
4. Check that your database target is the local demo database, then run:

```sh
npm run db:migrate   # MongoDB equivalent of "prisma migrate dev"
npx prisma db seed
npm run dev
```

**`prisma migrate dev` and MongoDB.** Prisma Migrate does not support MongoDB in Prisma 6.19.3 ([Prisma docs](https://www.prisma.io/docs/orm/overview/databases/mongodb), [Migrate limitations](https://www.prisma.io/docs/orm/v6/prisma-migrate/understanding-prisma-migrate/limitations-and-known-issues)), so the command cannot run here. Prisma's supported MongoDB workflow is [`prisma db push`](https://www.prisma.io/docs/orm/prisma-migrate/workflows/prototyping-your-schema). `npm run db:migrate` wraps it with a committed, numbered schema baseline in [prisma/migrations](prisma/migrations/README.md): it detects drift from the active schema, runs `db push` (never accepting data loss or resets), generates Prisma Client, records a ledger entry, verifies collections and indexes, and refuses non-local databases. It is safe to repeat. `npm run db:verify` re-checks collections and indexes read-only, and `npm run db:studio` opens Prisma Studio for the synthetic records and bcrypt-hash demo.

### Environment and local accounts

| Variables | Use |
|---|---|
| `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL` | Database connection and authenticated app origin. |
| `DEMO_ACCOUNT_PASSWORD` | Local synthetic seed password. |
| `DEMO_EMPLOYER_PASSWORD`, `DEMO_ADMIN_PASSWORD` | Optional on loopback. Hosted seed passwords must be distinct. |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Optional Google OAuth client. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional company logo storage. |

Use **`LocalBloom!2026`** only for the local synthetic seed.

| Role | Synthetic login |
|---|---|
| Student | `student-a@internbloom.example` or `student-b@internbloom.example` |
| Employer | `employer-a@internbloom.example` or `employer-b@internbloom.example` |
| Admin | `admin@internbloom.example` |

Keep actual environment files and hosted demo passwords private. Check a release with `npm run lint`, `npm run typecheck`, and `npm run build`.

## Routes, API and safeguards

### Account registration

Public sign-up creates only two kinds of account, each through a validated server-side workflow in [lib/accounts.ts](lib/accounts.ts):

- **Student** (`accountType: "student"`, the default): name, email and password. Google sign-in remains available and is student-only.
- **Employer** (`accountType: "employer"`): name, email and password plus the company's name, industry, city, description and working environment. The user and a brand-new company are created in one Prisma transaction, so a failure leaves neither behind. The employer is linked only to that company and signs in with email and password. Listings still go through administrator moderation.

The request body can never choose a role or a company. Requests that include `role`, `companyId`, `userId` or `id`, or an unknown `accountType` (including `admin`), are rejected with 400. A company name that already exists is rejected with 409, so a new employer cannot claim an existing company. Administrators are created only by the seed script, and the admin Users page can still assign employers to companies.

| Access | Main routes |
|---|---|
| Public | `/`, `/internships`, internship details, `/companies`, company profiles, `/about`, `/contact`, and policy pages. |
| Guests | `/login` and `/register`. Registration starts with an account choice, **I'm a student** (`/register?type=student`) or **I'm an employer** (`/register?type=employer`). Signed-in users go to their workspace. |
| Student | `/dashboard`, `/dashboard/profile`, `/dashboard/saved`, own application history, and `/apply`. |
| Employer | `/employer`, with company, listings and applicant management scoped to the employer's own company. |
| Admin | `/admin`, with cross-company management and moderation. |

Public JSON reads cover the catalogue and companies. Registration always creates a student. Protected mutation endpoints scope internships to administrators or the assigned employer, and application and bookmark access to the current user or permitted staff. CV preview is a same-origin student request. [Endpoint permissions and examples](docs/API.md) · [Postman collection](docs/API_COLLECTION.json)

Passwords are hashed with bcrypt. Writes check origin, input, role and ownership. Database indexes protect duplicate applications and bookmarks. Closed or expired internships reject new applications. Employers submit listings for moderation, and administrator publication controls what the public catalogue shows. The CV route bounds file size and accepts only supported PDF and DOCX content.

**Deployment.** The semester deployment uses Vercel, MongoDB Atlas, Google OAuth in Testing mode, and Cloudinary. [Deployment guide](docs/DEPLOYMENT.md) · [Test evidence](docs/TEST_REPORT.md) · [Assignment checklist](docs/REQUIREMENTS_CHECKLIST.md)

## Team responsibilities

These are assigned areas. Confirm each member’s actual work before the academic submission.

| Member | Responsibility |
|---|---|
| **Alishba Inam** · 24i-2036 · Group Leader | **Full-Stack Architecture, Database and Security.** Architecture and integration; Prisma models, indexes and Atlas; bcrypt, JWT and OAuth; Proxy, RBAC and authorization; internship APIs and admin workspace; security verification, GitHub, Vercel and releases. |
| **Amna Zainab** · 24i-2085 | **Frontend Engineering and Employer Module.** Career Universe design, CSS 3D and motion; responsive components, homepage, navigation and company profiles; employer workspace and company management; Cloudinary uploads and visual and employer tests. |
| **Hafsa Naeem** · 24i-2001 | **Student Module and Application Workflows.** Student workspace and profile; PDF/DOCX import, validation and application prefill; persistence, bookmarks, APIs and Server Actions; status, withdrawal and ownership tests. |

### Academic notes

- **Demo video:** pending. [Demo guide](docs/DEMO_GUIDE.md) · [Viva notes](docs/VIVA_GUIDE.md)
- **Known limitations:** No automated data-deletion schedule, account recovery, email delivery or distributed sign-in throttling. Prisma 6 is out of maintenance; remaining tooling advisories are documented. [Requirements notes](docs/REQUIREMENTS_NOTES.md) · [Dependency evidence](docs/TEST_REPORT.md)
- **Tools acknowledgement:** Claude Code assisted with the original frontend. Codex assisted with backend setup, full-stack integration, frontend refinement and verification. ImageGen created selected visual assets.
