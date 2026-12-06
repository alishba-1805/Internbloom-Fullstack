<p align="center"><img src="public/images/logo.svg" width="260" alt="InternBloom"></p>

# InternBloom

**Your first step towards more.** InternBloom is an internship portal for university students in Pakistan. Students can explore roles, save opportunities and track applications. Employers manage their own company’s openings and review candidates. Administrators moderate listings and oversee the platform.

CS4032 Web Programming · BS Cyber Security · Fall 2026 · Group 41 · Topic 48 · Internship Portal for Students

| Member | Roll number | Group role |
|---|---|---|
| Alishba Inam | 24i-2036 | Group Leader |
| Amna Zainab | 24i-2085 | Group Member |
| Hafsa Naeem | 24i-2001 | Group Member |

## Run locally

Use Node.js 24 and npm. InternBloom uses Next.js 16.4.6 App Router, React 19.3.0, TypeScript, Tailwind 4.3.3, Prisma CLI/Client 6.19.3, MongoDB, Auth.js 5.0.0-beta.32 with Credentials and JWT sessions, and bcryptjs 3.0.3.

1. Run `npm install`. The install hook generates Prisma Client.
2. Copy `.env.example` to `.env` and set the generated `AUTH_SECRET`. Use the password in the next section as `DEMO_ACCOUNT_PASSWORD` for the local demonstration. Keep the predefined `AUTH_URL` for `http://localhost:3000`.
3. Start a MongoDB replica set. For a local standalone machine with `mongod` on PATH, run these commands in PowerShell from the app directory:

   ```powershell
   New-Item -ItemType Directory -Force .local-mongo | Out-Null
   mongod --dbpath .local-mongo --port 27841 --bind_ip 127.0.0.1 --replSet internbloom-local
   ```

   In a second terminal run `node tests/setup-local-db.mjs` once the server is listening. A hosted MongoDB Atlas database already supplies replica-set support. Use a database belonging to this project.

4. Run the following commands and open `http://localhost:3000`.

   ```sh
   npx prisma validate
   npx prisma generate
   npx prisma db push
   npx prisma db seed
   npm run dev
   ```

Generate a unique secret using `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`. Keep `.env` private.

Run `npm run lint`, `npm run typecheck`, and `npm run build` to verify the project. Run `npm run start` to serve the build. [Deployment steps](docs/DEPLOYMENT.md) · [Verification](docs/TEST_REPORT.md)

MongoDB uses `db push` to sync collections and indexes. Confirm this Prisma Migrate substitution with the instructor. The Studio bundled with Prisma 6.19.3 was verified against the local replica set, including the synthetic bcrypt hashes. Run `npx prisma studio --hostname 127.0.0.1` to open it for the database demo. [Schema history](prisma/migrations/README.md) · [Requirements notes](docs/REQUIREMENTS_NOTES.md)

### Local demo accounts

Set the sample local seed password to `LocalBloom!2026`. These addresses use a reserved fictional domain.

| Account | Email | Workspace |
|---|---|---|
| Student A | `student-a@internbloom.example` | `/dashboard` |
| Student B | `student-b@internbloom.example` | `/dashboard` |
| CedarByte recruiter | `employer-a@internbloom.example` | `/employer` |
| FalconShield recruiter | `employer-b@internbloom.example` | `/employer` |
| Administrator | `admin@internbloom.example` | `/admin` |

Existing accounts keep their original hashes on reseed. Hosted demo seeds require distinct student, employer and admin passwords. Share privileged credentials privately with the grader.

## Permissions and routes

| Area | Public visitor | Student (USER) | Employer | Admin |
|---|---|---|---|---|
| Public catalog | Browse and search | Browse and search | Browse and search | Browse and search |
| Student profile and bookmarks | Sign in | Own | — | — |
| Applications | Sign in | Submit, read or withdraw own | Read and review company applicants | Read and review all |
| Internships | Published detail | Published detail | Create and edit own drafts, request review, close and delete eligible listings | Full CRUD and moderation for all companies |
| Companies | Public profiles | Public profiles | Edit assigned company | Create and edit all companies |
| Accounts | Register a student | Own profile | Own profile | View safe records and assign employers |

| Routes | Access |
|---|---|
| `/` · `/internships` · `/internships/[id]` · `/companies` · `/companies/[id]` · `/about` · `/contact` · `/terms` · `/privacy` · `/cookies` | Public |
| `/login` · `/register` | Guests. Signed-in users go to their workspace. |
| `/apply` · `/dashboard` · `/dashboard/profile` · `/dashboard/saved` | Students |
| `/dashboard/applications` · `/dashboard/applications/[id]` | Students, own applications |
| `/employer` · `/employer/company` · `/employer/internships` · `/employer/internships/new` · `/employer/internships/[id]/edit` · `/employer/applications` · `/employer/applications/[id]` | Employers, assigned company |
| `/admin` · `/admin/users` · `/admin/companies` · `/admin/companies/[id]` · `/admin/internships` · `/admin/internships/new` · `/admin/internships/[id]/edit` · `/admin/applications` · `/admin/applications/[id]` | Administrators |

### JSON API

| Endpoint | Methods and access |
|---|---|
| `/api/register` | POST public registration |
| `/api/internships` | GET public search. POST admin or assigned employer. |
| `/api/internships/[id]` | GET public published detail. PATCH and DELETE admin or owning employer. |
| `/api/companies` | GET public. POST admin. |
| `/api/companies/[id]` | GET public. PATCH admin or assigned employer. |
| `/api/applications` | GET scoped to signed-in role. POST student. |
| `/api/applications/[id]` | GET or PATCH by owner, owning employer or admin. Student PATCH only withdraws. |
| `/api/saved` | GET and POST student. |
| `/api/saved/[id]` | DELETE owning student. |
| `/api/profile` | GET and PATCH signed-in user’s safe fields. |
| `/api/profile/cv` | POST authenticated student, same-origin binary PDF or DOCX preview. |
| `/api/admin/users` | GET admin. |
| `/api/auth/[...nextauth]` | Auth.js-managed GET and POST. |

[API guide and session setup](docs/API.md) · [Postman collection](docs/API_COLLECTION.json)

## Student CV import

Students can review suggestions from text-based PDF or DOCX files up to 2 MB in their profile. The importer supports explicitly labelled names, universities, degrees and semesters. Students can choose and edit suggestions before saving. Contact details, account credentials and role are outside the importer. The source file is processed temporarily and is never saved or sent to an AI service. Existing profile fields and application snapshots use the same MongoDB schema.

## Architecture and data

Server Components read through a shared Prisma Client. The public search uses URL filters and the registration form uses browser fetch. REST handlers and Server Actions reuse the server-side business rules. Next.js Proxy manages early navigation while private pages, handlers and actions reload the current database user for authorisation.

The schema defines eight collections. Company, User, Internship and Application carry the core records. Skill and InternshipSkill implement a many-to-many relationship. SavedInternship links students to bookmarked opportunities and Account stores optional Google provider identities. An initial seed creates eight companies, 24 internships, 53 skills, five accounts, four applications and four bookmarks.

![Entity-relationship diagram](docs/erd.png)

[Architecture and workflows](docs/architecture.md) · [Editable ERD](docs/erd.mmd) · [Prisma schema](prisma/schema.prisma)

### Business rules and security

- Public registration creates USER accounts. The password is bcrypt-hashed and credentials are checked by Auth.js. Sessions expose the user ID and role. API responses use selected safe fields.
- Students can apply to published, unexpired internships with a completed profile. The server assigns ownership from the session and stores a profile snapshot. The unique student–internship index blocks duplicate and simultaneous submissions. Withdrawal retains the record and prevents reapplication.
- Employer operations are scoped to the employer’s current company. An administrator approves publication. Application review enforces valid status transitions and records a timeline. Accepted, rejected and withdrawn applications are terminal.
- Listings require valid deadlines, existing companies and non-negative stipends. Published or pending records require workflow changes before deletion. Referenced records are retained to preserve history. Bookmarks use a unique index.
- Database roles and record ownership are checked in each private entry point. Cookie-authenticated JSON writes validate their origin and content type. Auth callbacks accept validated application paths. Validation and business conflicts return safe feedback.

## Group responsibilities and review

The agreed allocations are implementation and viva responsibilities. Individual authorship and completed member work should be recorded after each member performs and reviews her work on the shared laptop. The semester statement gives no per-member commit quota. Shared release commits do not establish who implemented individual features.

| Member | Allocation | Feature ownership and review |
|---|---:|---|
| Alishba | 35% | `prisma/`, `auth.ts`, `proxy.ts`, internship data and API, integration, GitHub and deployment. Review migrations, role isolation and publication. |
| Amna | 33% | Public design, navigation, company profiles, employer workspace, company edits and Cloudinary. Review mobile layouts and employer scope. |
| Hafsa | 32% | Student workspace, CV-assisted profile, bookmarks, application workflows, validation and Server Actions. Review form feedback, ownership, duplicate submissions and withdrawal. |

Use short turns on the shared laptop. The member leading each feature uses her verified repository-local Git identity when committing her own completed changes. One teammate runs the acceptance checklist and reviews the diff before integration. Alishba coordinates authorised remote writes. [Demo guide](docs/DEMO_GUIDE.md) · [Viva notes](docs/VIVA_GUIDE.md)

## Submission and limitations

The final product release is published on `main`. The separate Vercel deployment uses Atlas and passed production checks for database reads and writes, Credentials, role-based access, and Cloudinary upload. Production Google OAuth is configured in Testing mode. A tester reached the student workspace and Atlas confirmed the linked student identity. The tester also confirmed production logout, the protected-dashboard redirect and repeat sign-in. The submission video is pending. [GitHub repository](https://github.com/alishba-1805/Internbloom-Fullstack) · [Live deployment](https://internbloom-fullstack.vercel.app) The project uses synthetic demonstration records and lacks account recovery, email delivery and distributed sign-in throttling. Prisma 6 has reached end of maintenance and its CLI dependency advisories are tracked in the test report. [Test report](docs/TEST_REPORT.md) · [Rubric checklist](docs/REQUIREMENTS_CHECKLIST.md)

Claude Code assisted with the Assignment 3 frontend. Codex assisted with the semester migration, implementation, verification, and documentation. ImageGen created the glass career gateway and the student onboarding artwork. The team can explain the interactive scene, visual design and motion using the frontend architecture notes. Members must review and explain the code they present.
