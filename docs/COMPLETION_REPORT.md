# InternBloom semester project completion report

## Workspace and implementation

The baseline was the clean Assignment 3 repository at `Web/Assignment 3/internbloom`, commit `90f71a4`. Its latest archive was `A3_G41_24i-2036_24i-2085_24i-2001.zip`. The 47 copied source, configuration and asset files matched the archive. Assignment 3’s worktree remained clean and its GitHub repository and deployment were left independent.

The semester implementation is at `Web/Project/internbloom-fullstack`. It retains the public slugs, local company logos, illustration and forest-green/ivory identity. The public interface now has database-backed metrics, URL filters, role availability, persistent applications and bookmarks, and the three responsive workspaces. The five-page project PDF, Assignment 3 statement, 28 lecture photographs and nine scanned ReactWeb pages were reviewed. See the [reference and interpretation notes](REQUIREMENTS_NOTES.md).

| Layer | Verified configuration |
|---|---|
| UI and framework | Next.js 16.4.6 App Router, React 19.3.0, TypeScript, Tailwind 4.3.3 |
| Runtime and package manager | Node.js 24.11.0, npm 11.6.1 and the pinned lockfile |
| Persistence | Prisma CLI and Client 6.19.3 with MongoDB 9.0 replica-set verification |
| Identity | Auth.js 5.0.0-beta.32 Credentials, bcryptjs 3.0.3 cost-12 hashes, eight-hour JWT sessions |
| Role checks | Root Proxy pre-check plus current database role and scoped access in private pages, API handlers and actions |
| Seed | Eight companies, 24 internships, 53 skills, 76 internship–skill links, five accounts, four applications and four bookmarks |

The schema has eight Prisma models, including the Account model for optional Google identities. Company to Internship, User to Application, and Internship to Application are one-to-many. Internship to Skill is many-to-many through InternshipSkill. Applications and bookmarks link the student to the internship, with a compound unique constraint for each pair. The embedded status history holds dated events. [ERD](erd.png) · [Schema](../prisma/schema.prisma)

## Routes, actions and checks

The [README](../README.md) contains the full permission matrix and public and protected route table. Students own their profiles, bookmarks and applications. Employers manage and review only their assigned company’s records. Admins manage listings, moderation, companies, employer assignments and platform applications. Guests can browse the public catalog and register as students.

The app implements 12 application Route Handler files and 21 method/path pairs, plus the Auth.js catch-all. Internship CRUD includes a dynamic route, publication checks and deletion guards. JSON writes verify origin and content type. Private responses use selected fields. Application availability, ownership, duplicate prevention and transition checks run on the server. [API table](API.md) · [Collection](API_COLLECTION.json)

The 13 workflow Server Actions cover application submission, review and withdrawal, internship creation, editing and deletion, saving and removing bookmarks, student profile updates, company creation and updates, logo upload, and employer assignment. The Credentials login, optional Google sign-in and logout use three additional Server Actions. [Mutations](../app/actions/mutations.ts) · [Session actions](../app/actions/session.ts)

The production build and browser verification covered Credentials flows, stable callbacks, company ownership, student ownership, moderation, persistent form submissions, duplicate requests, invalid terminal transitions, and synthetic hash verification. A fresh ZIP extraction installed dependencies, validated/generated Prisma Client, applied indexes, seeded twice, and passed lint, TypeScript and build. [Executed checks and limitations](TEST_REPORT.md)

## Handoff and submission

- The employer role (+2), Cloudinary uploads (+2), and the Vercel deployment with live Atlas reads and writes (+3) passed production checks. Google OAuth (+3) passed a full local sign-in flow. The deployed production provider advertises the exact HTTPS callback. The tester reached the student workspace, and Atlas confirmed the persisted provider identity linked to a USER without provider tokens. The tester confirmed production logout, the protected-dashboard redirect and repeat Google sign-in. Atlas still contains one token-free provider identity linked to a USER. [Release 2 results](TEST_REPORT.md)
- The shared baseline release uses the independent [semester GitHub repository](https://github.com/alishba-1805/Internbloom-Fullstack). Release attribution records the group leader’s publication of the shared baseline. Individual contributions require their own genuine development and review evidence. Release 2 publication and deployment require authorization.
- The source package contains the required technical deliverables. The official submission still needs the team’s video, contribution confirmation, and the instructor’s response on the MongoDB schema-workflow substitution. [Demo guide](DEMO_GUIDE.md) · [Viva guide](VIVA_GUIDE.md) · [Checklist](REQUIREMENTS_CHECKLIST.md)
- Confirm `prisma db push` and the versioned MongoDB schema history with the instructor in place of the required `migrate dev`. Prisma Studio 6.19.3 was verified locally, so a database-viewer substitution was unnecessary in the tested environment. Confirm the video filename on the portal.
- Prisma 6 is out of maintenance and its CLI dependency advisory remains unresolved within this connector version. See the [audit results](TEST_REPORT.md). Hosted workflows require separate project credentials and synthetic grading data.
