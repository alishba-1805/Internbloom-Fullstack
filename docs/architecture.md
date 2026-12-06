# Architecture

InternBloom is a single App Router application. The public catalog reads MongoDB directly from async Server Components. Dashboard loaders use the same database client and scope reads to the current identity. Forms send writes through Server Actions. REST Route Handlers serve clients such as Postman and the registration form.

```mermaid
flowchart TD
  Browser -->|Page request| Proxy
  Proxy -->|Allowed| Page[Server Component]
  Proxy -->|Sign in or workspace| Login[Auth pages and redirect]
  Page -->|Private page| Actor[Load current user and role]
  Browser -->|JSON request| API[Route Handler]
  API -->|Private operation| Actor
  Browser -->|Form submission| Action[Server Action]
  Action --> Actor
  Actor --> Domain[Validate input and enforce ownership]
  Page -->|Public catalog| Query[Public database query]
  Domain --> Prisma[Shared Prisma Client]
  Query --> Prisma
  Prisma --> MongoDB
```

## Authentication and authorisation

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Auth.js
  participant P as Prisma
  B->>A: Email and password through Credentials
  A->>P: Find normalized email and select hash
  A->>A: bcrypt.compare
  A-->>B: Auth.js JWT session cookie
  B->>A: Subsequent request with session cookie
  A-->>B: Session identifies user and advisory role
  Note over A,P: Private loaders and writes reload the actual database role
```

Authentication establishes identity. Authorisation decides whether that identity can read or change a particular record. The root `proxy.ts` handles early navigation. It normally reads the Auth.js session only and checks the current role if a role claim rejects a page the user may have gained access to. Each protected page, JSON handler and Server Action uses a fresh, selected database identity. Employer scope follows the authenticated account’s assigned `companyId`, and student scope uses the authenticated student’s `id`.

Credentials sign-in selects the hash only inside the provider. The JWT session presents an ID and role. Google uses an official provider and an adapter-backed `Account` identity when configured. A new Google account receives the database’s USER default. The provider must supply a verified email. A conflicting existing email requires its original sign-in method. Google tokens are discarded by the account mapping.

## Components, actions and request data

A Server Component reads records and renders JSX on the server. A Server Action is a server-executed function called by an HTML form. A Route Handler processes HTTP methods and responds with JSON. Actions and handlers call the same permission and business logic modules in `lib/`. React state holds values currently entered in a form and displays submission status. Prisma writes persist successful operations across browser sessions.

The registration form demonstrates a browser `fetch()` with a JSON request. The search form puts filters in the URL. Catalog reads use a validated Prisma filter and pagination. API mutations require the configured same-origin `Origin` and JSON content type. The HTTP adapter maps expected validation, conflicts and unauthorised operations to consistent JSON. Server Actions use Next.js origin handling and independently verify identity and ownership.

## Listing and application workflows

```mermaid
flowchart LR
  Draft --> Pending
  Pending -->|Return for edits| Draft
  Pending -->|Administrator approves| Published
  Draft -->|Administrator publishes| Published
  Published --> Closed
  Closed -->|Reopen editing| Draft
```

Employers can edit drafts for their assigned company, submit them for moderation, return pending listings to draft, and close published listings. Administrators can update content and moderate any listing. Changing a company after listing creation is prohibited. The public list contains open published listings. Published detail pages remain available after the deadline and show that applications are closed. Closed, draft and pending details are excluded from public reads.

```mermaid
flowchart LR
  Submitted --> Review[Under review]
  Submitted --> Rejected
  Review --> Shortlisted
  Review --> Accepted
  Review --> Rejected
  Shortlisted --> Accepted
  Shortlisted --> Rejected
  Submitted --> Withdrawn
  Review --> Withdrawn
  Shortlisted --> Withdrawn
```

The student can withdraw their own application from Submitted, Under review or Shortlisted. Staff may review within their authorized scope. Accepted, Rejected and Withdrawn are terminal. An application snapshots the student’s current profile and stores every status change as an embedded timestamped event. One application per student and internship applies even after withdrawal.

Applications and bookmarks have compound MongoDB unique indexes. Application and bookmark creation and internship deletion take a write on the same internship document inside a transaction. This coordinates their availability and relationship checks. Status updates compare the previous status before appending an event. Listings use a revision so a concurrent moderation or content change produces a conflict. Listing deletion requires a draft or closed listing with no saved records or application references.

## Data model

A company has multiple internships and employers. A user has many applications, bookmarks and OAuth identities. Internships and skills have a many-to-many relationship through `InternshipSkill`. A bookmark joins a student and internship. Model IDs use MongoDB ObjectIds and public URLs use readable slugs. Documents with relationships retain references by ObjectId, and the app rejects deletes that would break relevant references. See the [ERD](erd.png) and [Prisma schema](../prisma/schema.prisma).

## Student CV preview

The profile editor sends a bounded binary request to the student-only CV Route Handler. The handler checks origin, role, MIME type and bytes. The PDF reader extracts text from at most six pages. The DOCX reader validates the archive and reads just the bounded main XML document without resolving external entities. Conflicting or unlabeled values produce no suggestion. The browser shows optional suggestions and copies only the selected values into editable inputs. The existing profile Server Action validates and saves approved fields. MongoDB stores only the approved profile data, and the application form continues to use that saved profile.

## Career Universe frontend

The public experience uses an obsidian canvas, magenta light and a geometric sans-serif hierarchy. Shared fluid gutters and panel spacing apply across the site. Catalogues and management workspaces use wider shells, while auth forms and reading pages retain narrower measures. The catalogue chooses columns from its actual result width, independently of the viewport breakpoint that places its filters. The homepage opens with a full-width career gateway and keeps the search in a readable part of the scene. Featured roles, field links, the application journey and company links use distinct arrangements. Operational workspaces use quieter surfaces and reserve accents for navigation and status.

The homepage remains a Server Component. It sends only public field names and opening counts to `components/CareerScene.tsx`. Six CSS faces form a cube and three field links sit at different Z positions. Pointer input updates two CSS variables through one scheduled animation frame. Touch and reduced-motion users retain the same field links in a fixed view. The timeline uses a CSS view timeline to draw its progress line as it enters the viewport. Browsers that lack that feature show a complete line. There is no WebGL requirement or continuous animation loop.

The catalogue submits search and filters to the existing server route through URL parameters. Active filters link back to the same route with a single parameter removed. The split authentication pages reuse the existing Credentials and Google actions and the validated callback. Password visibility changes only the input display. The forms use Google’s published dark sign-in artwork with the existing Auth.js action. Dashboard navigation, forms and table styles share the same theme and retain their existing role checks. The same six-faced cube decorates the homepage, onboarding and workspace backgrounds. Decorative geometry cannot take focus or pointer input. Scroll-linked animations require browser support and respect reduced motion.
