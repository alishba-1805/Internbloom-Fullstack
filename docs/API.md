# InternBloom REST API

Import [API_COLLECTION.json](API_COLLECTION.json) in Postman. Set `baseUrl` to the canonical origin without a trailing slash, such as `http://localhost:3000`. Fill record IDs from GET responses and set `futureDate` to a future Pakistan calendar date in YYYY-MM-DD format. Use a synthetic database for the collection.

## Establish a session

1. Clear old cookies for the host when changing roles.
2. Send GET `{{baseUrl}}/api/auth/csrf` and retain its cookie in the Postman cookie jar. Copy the JSON `csrfToken` for the next request.
3. Send POST `{{baseUrl}}/api/auth/callback/credentials` with an `x-www-form-urlencoded` body containing `csrfToken`, `email`, `password`, and `callbackUrl={{baseUrl}}/workspace`. Use a synthetic account from the README. Auth.js sets the session cookie on success. Inspect GET `/api/profile` to confirm the role.
4. Keep the cookie jar enabled for authenticated requests. All custom writes require `Origin: {{baseUrl}}`. JSON writes also need `Content-Type: application/json`.
5. Disable cookies or clear the jar for the 401 case. Sign in as a student for the admin-user 403. Use a known synthetic Student B application ID while signed in as Student A to demonstrate a concealed 404.

## Request and response contracts

Detail endpoints for internships and companies accept ObjectIds or slugs. Private application and bookmark endpoints use 24-digit hexadecimal ObjectIds. The internship list accepts `q`, `field`, `city`, `mode`, `paid` (`paid` or `unpaid`), `sort` (`recent`, `stipend`, `deadline`) and `page`. Reads and deletes use no JSON body. An employer's company is derived from the current account. Status updates use `publicationStatus` for internships and `status` for applications.

Success returns `{ "data": ... }`. Errors return `{ "error": "A readable message." }`. Expected failures include 400 validation, 401 authentication, 403 role or origin denial, 404 missing or concealed records, and 409 business conflicts. Unexpected server failures return 500.

| Method | Path | Access | Example body fields | Expected success | Common errors |
|---|---|---|---|---|---|
| POST | `/api/register` | Public | `accountType` (`student` default, or `employer`), name, email, password, confirmPassword; employers also companyName, industry, location, description, culture | 201 Safe USER or EMPLOYER profile. Employer registration creates the user and a new company atomically. `role`, `companyId`, `userId`, `id` or any other `accountType` is rejected | 400, 403, 409 (duplicate email or company name) |
| GET | `/api/internships` | Public | — | 200 items, total, page, pages | 400 |
| GET | `/api/internships/[id]` | Public, published only | — | 200 Listing with company and skills | 400, 404 |
| POST | `/api/internships` | Admin or assigned employer | companyId, title, field, location, workMode, duration, stipend, deadline, description, responsibilities, requirements, skills, publicationStatus | 201 New listing; use id as listingId | 400, 401, 403, 404, 409 |
| PATCH | `/api/internships/[id]` | Admin or owning employer | title, stipend | 200 Updated listing | 400, 401, 403, 404, 409 |
| DELETE | `/api/internships/[id]` | Admin or owning employer; eligible listings only | — | 200 Deleted listing id | 400, 401, 403, 404, 409 |
| GET | `/api/companies` | Public | — | 200 Company summaries and open counts | 500 |
| GET | `/api/companies/[id]` | Public | — | 200 Company with open listings | 400, 404 |
| POST | `/api/companies` | Admin | name, industry, location, description, culture | 201 New company | 400, 401, 403, 409 |
| PATCH | `/api/companies/[id]` | Admin or assigned employer | industry | 200 Updated company | 400, 401, 403, 404 |
| GET | `/api/applications` | Signed in, scoped by role | — | 200 Applications in scope | 401, 403 |
| POST | `/api/applications` | Student with a complete profile | internshipId, confirmed, motivation | 201 New application; use id as applicationId | 400, 401, 403, 409 |
| GET | `/api/applications/[id]` | Owning student, owning employer or admin | — | 200 Application with timestamped history | 400, 401, 404 |
| PATCH | `/api/applications/[id]` | Owning employer or admin | status | 200 Updated status and history | 400, 401, 403, 404, 409 |
| GET | `/api/saved` | Student | — | 200 Own bookmarks | 401, 403 |
| POST | `/api/saved` | Student | internshipId | 201 Bookmark; use id as savedId | 400, 401, 403, 404, 409 |
| DELETE | `/api/saved/[id]` | Owning student | — | 200 Deleted bookmark id | 400, 401, 403, 404 |
| GET | `/api/profile` | Signed in | — | 200 Safe profile fields | 401 |
| PATCH | `/api/profile` | Signed in, student fields for USER | name, university, degree, semester | 200 Updated safe profile | 400, 401, 403 |
| POST | `/api/profile/cv` | Student and same origin | Raw PDF or DOCX bytes, up to 2 MB | 200 Optional `name`, `university`, `degree`, `semester` suggestions; no profile write | 400, 401, 403, 413, 415, 422 |
| GET | `/api/admin/users` | Admin | — | 200 Safe user summaries | 401, 403 |

For CV preview use Postman’s binary body and set the matching `Content-Type` to `application/pdf` or `application/vnd.openxmlformats-officedocument.wordprocessingml.document`. Choose a synthetic local file. The profile is saved separately through the existing profile workflow.

The listing creation body also accepts `publicationStatus`. A listing update can change title, field, location, workMode, duration, stipend, deadline, description, responsibilities, requirements, skills or publicationStatus when the workflow permits it.
