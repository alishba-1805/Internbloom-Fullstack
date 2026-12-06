# Individual viva notes

Read each assigned file and run one successful flow and one denied flow. Use the snippets as starting points and explain what each line does in the actual file.

## Alishba Inam · Full-Stack Architecture, Database and Security

Open `prisma/schema.prisma`, `prisma/seed.ts`, `lib/prisma.ts`, `auth.ts`, `lib/auth.ts`, `proxy.ts`, `lib/internships.ts` and `app/api/internships/[id]/route.ts`.

```prisma
@@unique([userId, internshipId])
```

The index treats the two ObjectIds as a pair. Different students can apply to the same internship. One student can apply to different internships. The database rejects a second document with the same pair.

```ts
const actor = await requireActor("EMPLOYER", "ADMIN");
return updateListing(actor, (await params).id, await jsonBody(request));
```

The handler verifies the current database role and validates the origin and JSON. The business logic queries the listing in the authorised ownership scope before applying allowlisted changes.

| Question | Easy-English answer |
|---|---|
| What is a MongoDB ObjectId? | A MongoDB document identifier. Prisma maps each ID field to `_id`. Public slugs are readable URL labels. |
| How do you model one-to-many? | Every internship stores one company’s ObjectId. A company may have several internships. |
| How do you model many-to-many? | Each InternshipSkill document links one internship and one skill. A unique pair prevents duplicate links. |
| Why a shared Prisma Client? | It reuses the database client instead of creating one for every page or request. |
| How do password hashes work? | bcrypt creates a salted, costly hash. Sign-in compares the submitted password to that hash. Encryption would allow decryption with a key. |
| What is inside the JWT session? | The Auth.js cookie represents the user ID and role claim. The session response exposes the same selected identity fields and expiry. |
| How can a new employer register safely? | `/register` asks for a student or employer account. The server reads an explicit `accountType`, never a role. `registerEmployer` in [lib/accounts.ts](../lib/accounts.ts) validates the account and company fields, then creates the company and the EMPLOYER user in one transaction linked only to that new company. Role, company ID or admin account types are rejected, duplicate company names return 409, and a failure leaves no partial records. |
| What is the difference between authentication and authorisation? | Authentication establishes identity. Authorisation applies roles and ownership to that identity. |
| Why check access after Proxy? | A server action or API can be called directly. The verified session identifies the account and the database gives us its current role and assignment. |
| Why `db push`? | The selected Prisma MongoDB connector syncs collections and indexes through `db push`. The repository records schema evolution in Git. |
| When do 401, 403 and 404 apply? | 401 means sign-in is needed. 403 means the session lacks the role or request permission. 404 also conceals records outside the caller’s scope. |

## Amna Zainab · Frontend Engineering and Employer Module

Open `app/layout.tsx`, `app/globals.css`, `app/internbloom.css`, `components/Navbar.tsx`, `components/dashboard/WorkspaceShell.tsx`, `app/employer/company/page.tsx`, `components/dashboard/CompanyEditor.tsx` and `lib/companies.ts`.

```ts
const actor = await requirePage("EMPLOYER", "/employer/company");
const company = actor.companyId ? await prisma.company.findUnique({ where: { id: actor.companyId }, select: companyFields }) : null;
```

This async Server Component gets the signed-in employer’s company from the database. The shared editor renders selected company data and passes inputs to the allowed update action.

| Question | Easy-English answer |
|---|---|
| What stays on the server? | The database read, upload secret and ownership checks. The client handles menu and form interactions. |
| How does a reusable component receive its data? | The parent passes typed props into functions such as CompanyCard or Field. |
| What makes an input controlled? | The React value is stored in state. `onChange` updates it as the user types. |
| How does moderation work? | Employers edit their drafts and submit them. Only an admin can publish. An employer can close an existing public listing. |
| Can Employer A edit Employer B’s company? | The company update looks for the requested record inside the signed-in employer’s company scope. It returns a generic 404 when the record falls outside that scope. |
| How does image upload work? | The upload checks identity and company ownership, checks the image type and size, then decodes and re-encodes it before sending it to Cloudinary. MongoDB stores the returned URL and ID. |
| How are tables usable on mobile? | The page fits the viewport. The table can scroll in its own keyboard-focusable region. |

## Hafsa Naeem · Student Module and Application Workflows

Open `components/ApplicationWorkspace.tsx`, `components/ApplicationForm.tsx`, `components/ApplicationTracker.tsx`, `app/actions/mutations.ts`, `lib/applications.ts`, `app/api/applications/route.ts` and `app/dashboard/applications/[id]/page.tsx`.

```ts
const row = await applyFor(await requireActor("USER"), Object.fromEntries(form));
return { success: "Application submitted.", href: `/dashboard/applications/${row.id}` };
```

The student ID comes from the Auth.js session and verified database record. The handler reuses the same application service. The action reports success after the write succeeds.

| Question | Easy-English answer |
|---|---|
| How does CV import work? | [ProfileEditor:23](../components/dashboard/ProfileEditor.tsx#L23) posts a synthetic PDF or DOCX. The [CV Route Handler:10](../app/api/profile/cv/route.ts#L10) checks role, origin and size. [importCv:167](../lib/cv-import.ts#L167) returns supported suggestions. The [profile action:64](../app/actions/mutations.ts#L64) only runs after the student reviews and saves. |
| Is the CV retained? | The uploaded bytes and preview are temporary. The account email, role and password cannot be changed by the importer. Only validated profile fields the student saves are stored. |
| What state survives refresh? | The saved profile, bookmarks and applications are in MongoDB. Text still being typed is React state. |
| What happens when two identical submissions arrive together? | The database index protects the student–internship pair. The transaction also checks the listing is available. A second submission returns a conflict. |
| Where is validation done? | The browser gives quick feedback. The server checks the ID, user, role, profile, deadline, motivation and confirmation. |
| How does a student see only their own record? | Queries filter by both the application’s ID and the signed-in student’s ID. |
| What is a Server Action? | A form invokes this server-side function to validate and write data. A Route Handler responds to an HTTP method and normally returns JSON. |
| Why snapshot the profile? | A submission preserves what the employer received even if the student edits their profile later. |
| When can someone withdraw? | The owner can withdraw while Submitted, Under review or Shortlisted. Terminal states cannot be changed. |
| What do GET, POST, PATCH and DELETE do? | GET reads, POST creates, PATCH changes fields or status, and DELETE removes an eligible record. |
