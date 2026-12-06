# Project statement interpretations

| Issue | Decision | Instructor confirmation |
|---|---|---|
| Page 2 names PostgreSQL in the Assignment 3 transition bullet | Use MongoDB because the stack paragraph and database checklist explicitly require MongoDB. | Provisional interpretation |
| Pages 2 and 4 require Prisma Migrate and `migrate dev` | Keep a numbered, reproducible schema baseline and run `npm run db:migrate` (drift check, `prisma db push`, generate, index verification) on an isolated replica set. See [schema evolution](../prisma/migrations/README.md). | Optional courtesy notice |
| Page 4 asks for Prisma Studio in the demo | The Studio bundled with Prisma CLI 6.19.3 was tested with the local MongoDB replica set. It read the model list, synthetic user rows with bcrypt hashes, and InternshipSkill references. Use this exact version for the video. Compass or Atlas Data Explorer is a contingency if the grading environment differs. | No substitution needed for the tested local setup |
| Page 2 asks for three Server Components marked `'use server'` | Keep reads in Server Components. Bind actual Server Actions to forms for creation, updates, deletion, and withdrawal. | Implementation interpretation |
| Page 2 ends the form-feedback requirement mid-sentence | Use labeled controls, browser and server validation, inline feedback, pending indicators, and accessible confirmation dialogs. | Implementation interpretation |
| Page 4 refers to Assignment 3 video rules | Record a 12–15 minute MP4 at 720p or higher with all three members. Proposed name `Project_G41_Video.mp4`. | Confirm filename and roll-number casing on the portal |

Prisma CLI and Prisma Client are both pinned to 6.19.3. Prisma 7 lacks MongoDB support. At the time of the implementation, Prisma 8 MongoDB was in Early Access and the release was still a release candidate. Prisma 6 ended maintenance on November 19, 2026. Verify the connector’s support and upgrade options before operational use. The general Studio documentation lists MongoDB as unsupported. The exact Studio build bundled with Prisma 6.19.3 verified local MongoDB reads in Chrome. [Prisma release status](https://www.prisma.io/docs/orm/release-status) · [Prisma 6 MongoDB connector](https://www.prisma.io/docs/orm/v6/overview/databases/mongodb) · [Prisma Studio documentation](https://www.prisma.io/docs/orm/v6/tools/prisma-studio)

## Reference review

The five-page semester statement controls the scope. The Assignment 3 statement confirms Topic 48 and the earlier video format. The latest Assignment 3 archive and clean source at commit `90f71a4` matched across all 47 copied files. The archive README differs from the repository README. The repository README served as a reference for the semester rewrite.

Both lecture archives matched their extracted folders. Reviewed the 16 Next.js photographs, the 12 React photographs, and all nine scanned pages of `ReactWeb.pdf`.

| Material | Concepts used |
|---|---|
| Next.js photos 1–2 | Identity, roles, bcrypt, token-backed sessions, and matched request protection |
| Next.js photos 3–10 | Client `fetch()`, HTTP methods and responses, and server request checks |
| Next.js photos 11–16 | App Router pages and layouts, async Server Components, MongoDB and Prisma, Client Components, and form-bound Server Actions |
| React photographs and PDF scans | Reusable function components, props, conditional rendering, arrays and JSX, `useState`, controlled inputs, promises, and asynchronous requests |

The app uses Auth.js-verified sessions and secure cookies. Classroom hardcoded tokens and header logging served only as examples of request flow.
