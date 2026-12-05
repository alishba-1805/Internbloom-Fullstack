# 14-minute demo · Group 41

Record an MP4 at 720p or higher with all three members speaking. If the portal requires a Drive link, set sharing to Anyone with the link, Viewer, and test the link in a private browser before submission. The proposed filename is `Project_G41_Video.mp4`. Confirm the filename with the instructor. Start the verified local viewer with `npx prisma studio --hostname 127.0.0.1`.

Start with a dedicated synthetic database and an open listing that neither demo student has applied to. Set up separate browser profiles for the student, employer and admin. Use a seed account for each role and keep login secrets, session cookies and database URLs out of the recording.

| Time | Speaker | What to show and say |
|---|---|---|
| 0:00–1:00 | Alishba | “We’re Group 41. Our topic is Internship Portal for Students. I’m Alishba Inam, with Amna Zainab and Hafsa Naeem. InternBloom started as our Assignment 3 frontend. It now stores company listings, accounts and applications in MongoDB. A student tracks their own activity, an employer works with their assigned company, and an administrator oversees moderation.” Describe the members’ actual work after group review. |
| 1:00–3:00 | Hafsa | “I’ll register a new student. Registration creates a student account. This wrong password gives a clear error.” Show sign-in, sign-out, then open `/dashboard/saved` while signed out. “The login page remembers the intended address. Once I sign in, I’m back at the saved internships page.” Use Student A for the next step. |
| 3:00–4:30 | Hafsa | “I can filter the catalogue and bookmark a role. My application uses the profile stored with my account. When I submit, the history shows the saved application and its status.” Show search, bookmark, application, refresh, and the timeline. |
| 4:30–5:30 | Amna | “This employer sees CedarByte’s internships and its applicants. I’ll submit a draft for moderation and move the student’s application to Under review.” Show the listing and applicant details. |
| 5:30–6:30 | Alishba | “The pending listing is visible here. I can review it and publish it for the public catalogue. Admin can also edit listings across companies.” Show the admin dashboard and the moderation action. |
| 6:30–8:30 | Alishba and Amna | Open `/admin` as Student A. Use the known synthetic Student B application URL as Student A and show the generic missing page. Use Employer A to open a known Employer B applicant URL. In Postman, clear cookies for a 401, then sign in as a student and call the admin-user endpoint for a 403. “The page checks are repeated for the API. A record outside my role or ownership never comes back in the response.” |
| 8:30–10:30 | Alishba | “Companies and internships are separate collections. The ObjectId connects them. Skills are shared through a join model. A unique pair blocks repeat applications. Credentials checks the stored hash and Auth.js manages the session cookie. The Proxy checks navigation and the Route Handler gets the current user and role again.” Open the Prisma schema, singleton, Credentials provider, proxy and protected internship PATCH. |
| 10:30–11:45 | Amna | “This company page reads the employer’s assigned company directly. The client only handles inputs and feedback. The company write checks the assignment again.” Open the employer company page, editor and company business logic. Show Cloudinary upload only if it has been configured and tested. |
| 11:45–13:00 | Hafsa | “The form sends the internship and motivation. The Server Action gets the student from the session. The application service checks availability, writes the profile snapshot, and records the first timeline event. Staff can review while students can withdraw eligible records.” Open the form, action, API and application service. |
| 13:00–14:00 | Alishba | In Prisma Studio 6.19.3, show collections, a synthetic user’s bcrypt hash, a company and its internship’s ObjectId reference, an InternshipSkill record, and the newly submitted application. “The viewer shows the saved records used in our earlier demo.” |

## Editor tabs

| Speaker | File and line | Code to highlight |
|---|---|---|
| Alishba | [prisma/schema.prisma:37](../prisma/schema.prisma#L37), [123](../prisma/schema.prisma#L123), [134](../prisma/schema.prisma#L134) | Role field, relation fields, join and compound indexes |
| Alishba | [lib/prisma.ts:5](../lib/prisma.ts#L5), [auth.ts:12](../auth.ts#L12), [auth.ts:45](../auth.ts#L45) | Shared client, bcrypt comparison and JWT callbacks |
| Alishba | [proxy.ts:7](../proxy.ts#L7), [lib/auth.ts:24](../lib/auth.ts#L24), [app/api/internships/[id]/route.ts:9](../app/api/internships/%5Bid%5D/route.ts#L9) | Matcher and redirect, current database role, protected PATCH |
| Amna | [Homepage](../app/page.tsx#L34), [CareerScene](../components/CareerScene.tsx#L8), [journey styles](../app/career-universe.css#L252) | Search, live field links, CSS perspective, scroll-linked progress and reduced motion |
| Amna | [app/employer/company/page.tsx:10](../app/employer/company/page.tsx#L10), [components/dashboard/CompanyEditor.tsx:9](../components/dashboard/CompanyEditor.tsx#L9) | Direct assigned-company read, reusable form fields and feedback |
| Amna | [lib/companies.ts:59](../lib/companies.ts#L59), [lib/companies.ts:70](../lib/companies.ts#L70) | Company update, logo validation and persistence |
| Hafsa | [components/ApplicationForm.tsx:7](../components/ApplicationForm.tsx#L7), [app/actions/mutations.ts:29](../app/actions/mutations.ts#L29), [app/api/applications/route.ts:9](../app/api/applications/route.ts#L9) | Controlled form, mutation, route handler |
| Hafsa | [lib/applications.ts:17](../lib/applications.ts#L17), [lib/applications.ts:45](../lib/applications.ts#L45), [lib/applications.ts:94](../lib/applications.ts#L94) | Scope, transaction and concurrency, transitions |
