import { expect, request as playwrightRequest, test, type APIRequestContext, type Page } from "@playwright/test";
import { MongoClient, ObjectId } from "mongodb";

const baseURL = process.env.INTERNBLOOM_TEST_URL || "http://localhost:3000";
const password = process.env.DEMO_ACCOUNT_PASSWORD || "LocalBloom!2026";
const dbUrl = process.env.INTERNBLOOM_TEST_DATABASE_URL || "mongodb://127.0.0.1:27841/internbloom_test?replicaSet=internbloom-local";
const origin = new URL(baseURL).origin;

type Demo = "student-a" | "student-b" | "employer-a" | "employer-b" | "admin";
type Json = Record<string, unknown>;
type DemoPaths = { adminId: string; companyId: string; studentBApplication: string; falconApplication: string };

async function testDatabase() {
  if (!["127.0.0.1", "localhost"].includes(new URL(baseURL).hostname)) throw new Error("The test server must be local.");
  const parsed = new URL(dbUrl);
  if (parsed.pathname !== "/internbloom_test" || !["127.0.0.1", "localhost"].includes(parsed.hostname)) {
    throw new Error("Tests require the isolated local internbloom_test database.");
  }
  const client = new MongoClient(dbUrl);
  const db = client.db();
  const state = await db.collection("User").findOne({ email: "admin@internbloom.example" }, { projection: { _id: 1 } });
  const first = await db.collection("Company").findOne({ slug: "cedarbyte-labs" });
  const second = await db.collection("User").findOne({ email: "student-b@internbloom.example" });
  const cedarListing = await db.collection("Internship").findOne({ slug: "frontend-web-intern" });
  const falconListing = await db.collection("Internship").findOne({ slug: "soc-analyst-intern" });
  const studentB = await db.collection("Application").findOne({ userId: second?._id, internshipId: cedarListing?._id });
  const falcon = await db.collection("Application").findOne({ userId: second?._id, internshipId: falconListing?._id });
  await client.close();
  if (!state || !first || !studentB || !falcon) throw new Error("Seed the isolated test database first.");
  return { adminId: String(state._id), companyId: String(first._id), studentBApplication: String(studentB._id), falconApplication: String(falcon._id) };
}

let ids: DemoPaths;
test.beforeAll(async () => {
  ids = await testDatabase();
  const app = await signedIn("admin");
  try {
    const profile = await (await app.get("/api/profile")).json();
    if (profile.data.id !== ids.adminId) throw new Error("The app is not using the isolated test database.");
  } finally { await app.dispose(); }
});

async function credentials(context: APIRequestContext, role: Demo, secret = password, callback = "/workspace") {
  const { csrfToken } = await (await context.get("/api/auth/csrf")).json();
  return context.post("/api/auth/callback/credentials", {
    form: { csrfToken, email: `${role}@internbloom.example`, password: secret, callbackUrl: origin + callback },
    maxRedirects: 0,
  });
}

async function signedIn(role: Demo) {
  const context = await playwrightRequest.newContext({ baseURL, extraHTTPHeaders: { Origin: origin } });
  expect((await credentials(context, role)).status()).toBe(302);
  const profile = await context.get("/api/profile");
  expect(profile.ok()).toBeTruthy();
  return context;
}

function listing(companyId: string, title: string, publicationStatus = "DRAFT") {
  return {
    companyId, title, field: "Software Development", location: "Islamabad", workMode: "Hybrid",
    duration: "10 weeks", stipend: 30000,
    deadline: new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10),
    description: "Work with a mentor to improve the university appointment dashboard and share weekly updates.",
    responsibilities: ["Review accessible forms", "Share project updates"], requirements: ["Currently enrolled"],
    skills: ["React", "TypeScript"], publicationStatus,
  };
}

test("public pages, search and deployment response contracts", async ({ request }) => {
  for (const path of ["/", "/about", "/internships", "/internships/frontend-web-intern", "/companies", "/companies/cedarbyte-labs", "/login", "/register"]) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
  expect((await request.get("/api/internships/qa-testing-intern")).status()).toBe(404);
  expect((await request.get("/api/internships/invalid!")).status()).toBe(400);
  expect((await request.get("/api/internships/does-not-exist")).status()).toBe(404);
  expect((await request.get("/api/internships?page=0")).status()).toBe(400);
  const results = await request.get("/api/internships?q=security&field=Cybersecurity&city=Rawalpindi&paid=paid&page=1");
  expect(results.status()).toBe(200);
  const { data } = await results.json();
  expect(data.total).toBeGreaterThan(0);
  expect(data.items.every((row: Json) => row.field === "Cybersecurity" && row.location === "Rawalpindi")).toBeTruthy();
  expect((await request.get("/api/internships?page=2")).status()).toBe(200);
  expect((await request.get("/api/companies")).status()).toBe(200);
  expect((await request.get("/api/companies/cedarbyte-labs")).status()).toBe(200);
});

test("registration validation, hash storage and session permissions", async () => {
  const visitor = await playwrightRequest.newContext({ baseURL, extraHTTPHeaders: { Origin: origin } });
  const client = new MongoClient(dbUrl);
  try {
    for (const url of ["/api/profile", "/api/applications", "/api/saved", "/api/admin/users"]) {
      const response = await visitor.get(url);
      expect(response.status()).toBe(401);
      expect(await response.json()).toEqual({ error: "Sign in to continue." });
    }
    const protectedPage = await visitor.get("/dashboard/saved", { maxRedirects: 0 });
    expect(protectedPage.headers().location).toContain("callbackUrl=%2Fdashboard%2Fsaved");
    expect((await visitor.post("/api/register", { data: {} })).status()).toBe(400);
    const email = `qa-${Date.now()}@internbloom.example`;
    const payload = { name: "Synthetic QA Student", email, password, confirmPassword: password };
    for (const tamper of [{ role: "ADMIN" }, { role: "EMPLOYER" }, { companyId: ids.companyId }]) {
      expect((await visitor.post("/api/register", { data: { ...payload, ...tamper } })).status()).toBe(400);
    }
    expect((await visitor.post("/api/register", { data: { ...payload, accountType: "admin" } })).status()).toBe(400);
    expect(await client.db().collection("User").countDocuments({ email })).toBe(0);
    expect((await visitor.post("/api/register", { data: { ...payload, email: "invalid-email" } })).status()).toBe(400);
    expect((await visitor.post("/api/register", { data: { ...payload, password: "weak", confirmPassword: "weak" } })).status()).toBe(400);
    expect((await visitor.post("/api/register", { data: { ...payload, confirmPassword: "mismatched-password" } })).status()).toBe(400);
    const registered = await visitor.post("/api/register", { data: payload });
    expect(registered.status()).toBe(201);
    expect((await registered.json()).data.role).toBe("USER");
    expect(await registered.text()).not.toContain("passwordHash");
    expect((await visitor.post("/api/register", { data: { ...payload, email: email.toUpperCase() } })).status()).toBe(409);
    const record = await client.db().collection("User").findOne({ email });
    expect(record?.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    expect(record?.passwordHash).not.toBe(password);
    const wrong = await credentials(visitor, "student-a", "incorrect-password");
    expect(wrong.headers().location).toContain("CredentialsSignin");
    expect((await visitor.get("/api/profile")).status()).toBe(401);
    await credentials(visitor, "student-a");
    expect((await visitor.get("/api/profile")).status()).toBe(200);
    const session = await (await visitor.get("/api/auth/session")).json();
    expect(Object.keys(session.user).sort()).toEqual(["id", "role"]);
    expect((await visitor.get("/api/admin/users")).status()).toBe(403);
    expect((await visitor.post("/api/internships", { data: listing(ids.companyId, "Blocked draft") })).status()).toBe(403);
    const changed = await visitor.patch("/api/profile", { data: { name: "Areeba Khan", role: "ADMIN", companyId: ids.companyId } });
    expect((await changed.json()).data.role).toBe("USER");
    expect((await visitor.get("/admin")).url()).toBe(`${origin}/dashboard`);
    expect((await visitor.get("/login")).url()).toBe(`${origin}/dashboard`);
    expect((await visitor.get("/register")).url()).toBe(`${origin}/dashboard`);
    expect((await visitor.get(`/api/applications/${ids.studentBApplication}`)).status()).toBe(404);
    expect((await visitor.patch(`/api/applications/${ids.studentBApplication}`, { data: { status: "WITHDRAWN" } })).status()).toBe(404);
    const unchanged = await client.db().collection("Application").findOne({ status: "SUBMITTED", fullName: "Mahnoor Ali" });
    expect(String(unchanged?._id)).toBe(ids.studentBApplication);
    expect((await visitor.patch("/api/profile", {
      headers: { Origin: "https://example.invalid" }, data: { name: "Wrong Origin" },
    })).status()).toBe(403);
  } finally {
    await visitor.dispose();
    await client.close();
  }
});

test("employer self-registration creates an owned company and enforces ownership", async ({ page }) => {
  const stamp = Date.now();
  const email = `employer-qa-${stamp}@internbloom.example`;
  const company = `QA Onboarding Studio ${stamp}`;
  const body = {
    accountType: "employer", name: "Synthetic Employer", email, password, confirmPassword: password,
    companyName: company, industry: "Education Software", location: "Islamabad",
    description: "Builds synthetic education tools for testing employer onboarding.",
    culture: "Interns shadow mentors and demo their work every week.",
  };
  const visitor = await playwrightRequest.newContext({ baseURL, extraHTTPHeaders: { Origin: origin } });
  const client = new MongoClient(dbUrl);
  const db = client.db();
  const created = { users: [] as string[], companies: [] as string[] };
  try {
    for (const bad of [{ accountType: "admin" }, { role: "ADMIN" }, { role: "EMPLOYER", accountType: "student" }, { companyId: ids.companyId },
      { email: "invalid" }, { password: "short", confirmPassword: "short" }, { confirmPassword: "different-password" },
      { description: "Too short" }, { location: "Atlantis" }, { companyName: "" }]) {
      expect((await visitor.post("/api/register", { data: { ...body, ...bad } })).status(), JSON.stringify(Object.keys(bad))).toBe(400);
    }
    expect(await db.collection("User").countDocuments({ email })).toBe(0);
    expect(await db.collection("Company").countDocuments({ name: company })).toBe(0);

    const registered = await visitor.post("/api/register", { data: body });
    expect(registered.status()).toBe(201);
    const account = (await registered.json()).data;
    expect(account.role).toBe("EMPLOYER");
    expect(await registered.text()).not.toContain("passwordHash");
    const user = await db.collection("User").findOne({ email });
    const owned = await db.collection("Company").findOne({ name: company });
    created.users.push(String(user?._id)); created.companies.push(String(owned?._id));
    expect(String(user?.companyId)).toBe(String(owned?._id));
    expect(user?.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    expect(await db.collection("User").countDocuments({ companyId: owned?._id })).toBe(1);

    // Duplicates are rejected without leaving a partial account or company behind.
    expect((await visitor.post("/api/register", { data: body })).status()).toBe(409);
    const otherEmail = `employer-qa-dup-${stamp}@internbloom.example`;
    expect((await visitor.post("/api/register", { data: { ...body, email: otherEmail } })).status()).toBe(409);
    expect(await db.collection("User").countDocuments({ email: otherEmail })).toBe(0);
    expect((await visitor.post("/api/register", { data: { ...body, email: otherEmail, companyName: "CedarByte Labs" } })).status()).toBe(409);
    expect(await db.collection("User").countDocuments({ email: otherEmail })).toBe(0);
    expect(await db.collection("Company").countDocuments({ slug: "cedarbyte-labs" })).toBe(1);

    // Sign in and use the workspace through the API.
    const { csrfToken } = await (await visitor.get("/api/auth/csrf")).json();
    const login = await visitor.post("/api/auth/callback/credentials", {
      form: { csrfToken, email, password, callbackUrl: `${origin}/workspace` }, maxRedirects: 0,
    });
    expect(login.status()).toBe(302);
    expect((await visitor.get("/employer", { maxRedirects: 0 })).status()).toBe(200);
    expect((await visitor.get("/admin")).url()).toBe(`${origin}/employer`);
    expect((await visitor.get("/api/admin/users")).status()).toBe(403);
    expect((await visitor.patch("/api/profile", { data: { name: "Synthetic Employer", role: "ADMIN", companyId: ids.companyId } })).status()).toBe(200);
    const after = await db.collection("User").findOne({ email });
    expect([after?.role, String(after?.companyId)]).toEqual(["EMPLOYER", String(owned?._id)]);
    expect((await visitor.post("/api/companies", { data: body })).status()).toBe(403);
    expect((await visitor.patch(`/api/companies/${owned?._id}`, { data: { industry: "Education Technology" } })).status()).toBe(200);
    expect((await visitor.patch("/api/companies/cedarbyte-labs", { data: { industry: "Hijacked" } })).status()).toBe(404);
    expect((await visitor.post("/api/internships", { data: listing(owned?._id.toString() ?? "", "Employer onboarding listing", "PUBLISHED") })).status()).toBe(403);
    // A company id in the request body is ignored; the listing always belongs to the employer's company.
    const draft = await visitor.post("/api/internships", { data: listing(ids.companyId, "Employer onboarding listing") });
    expect(draft.status()).toBe(201);
    const row = (await draft.json()).data;
    expect(row.companyId).toBe(String(owned?._id));
    expect((await visitor.patch(`/api/internships/${row.id}`, { data: { title: "Edited by owner" } })).status()).toBe(200);
    expect((await visitor.patch(`/api/internships/${row.id}`, { data: { publicationStatus: "PUBLISHED" } })).status()).toBe(403);
    expect((await visitor.patch("/api/internships/frontend-web-intern", { data: { title: "Not mine" } })).status()).toBe(404);
    expect((await visitor.get(`/api/applications/${ids.falconApplication}`)).status()).toBe(404);
    await db.collection("Internship").deleteMany({ companyId: owned?._id });

    // Browser path: choose the employer type, register and reach the workspace.
    const browserEmail = `employer-qa-ui-${stamp}@internbloom.example`;
    await go(page, "/register", "Create your account.");
    await page.getByRole("link", { name: /I'm an employer/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Register your company." })).toBeVisible();
    await page.getByLabel("Full name").fill("Browser Employer");
    await page.getByLabel("Email address").fill(browserEmail);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByLabel("Confirm password", { exact: true }).fill(password);
    await page.getByLabel("Company name").fill(`QA Browser Studio ${stamp}`);
    await page.getByLabel("Industry").fill("Analytics");
    await page.getByLabel("City").selectOption("Lahore");
    await page.getByLabel("Company description").fill("Synthetic analytics team created by the browser test.");
    await page.getByLabel("Working environment").fill("Collaborative reviews with a dedicated intern mentor.");
    await page.getByRole("button", { name: "Create employer account" }).click();
    await expect(page.getByText("Employer account and company created. Sign in to open your workspace.", { exact: true })).toBeVisible();
    await page.getByLabel("Email address").fill(browserEmail);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(`${origin}/employer`);
    await go(page, "/employer/company", "Company profile");
    await expect(page.getByLabel("Company name")).toHaveValue(`QA Browser Studio ${stamp}`);
    await go(page, "/employer/internships/new", /listing|internship/i);
    const browserUser = await db.collection("User").findOne({ email: browserEmail });
    created.users.push(String(browserUser?._id)); created.companies.push(String(browserUser?.companyId));
    expect(browserUser?.role).toBe("EMPLOYER");
  } finally {
    const companyIds = created.companies.filter((id) => /^[a-f\d]{24}$/i.test(id)).map((id) => new ObjectId(id));
    const userIds = created.users.filter((id) => /^[a-f\d]{24}$/i.test(id)).map((id) => new ObjectId(id));
    await db.collection("Internship").deleteMany({ companyId: { $in: companyIds } });
    await db.collection("User").deleteMany({ _id: { $in: userIds } });
    await db.collection("Company").deleteMany({ _id: { $in: companyIds } });
    await client.close();
    await visitor.dispose();
  }
});

test("listing CRUD, moderation, employer scope, and reviewed company profiles", async () => {
  const admin = await signedIn("admin");
  const employer = await signedIn("employer-a");
  const otherEmployer = await signedIn("employer-b");
  try {
    const users = await admin.get("/api/admin/users");
    expect(users.status()).toBe(200);
    expect(await users.text()).not.toContain("passwordHash");
    expect((await employer.get("/employer")).status()).toBe(200);
    expect((await employer.get("/admin")).url()).toBe(`${origin}/employer`);
    expect((await employer.get(`/api/applications/${ids.falconApplication}`)).status()).toBe(404);
    expect((await employer.patch(`/api/applications/${ids.falconApplication}`, { data: { status: "UNDER_REVIEW" } })).status()).toBe(404);
    expect((await employer.patch("/api/companies/falconshield-cyber", { data: { industry: "New industry" } })).status()).toBe(404);
    expect((await employer.patch("/api/companies/cedarbyte-labs", { data: { industry: "Software Products" } })).status()).toBe(200);
    expect((await admin.post("/api/companies", { data: { name: "Invalid" } })).status()).toBe(400);
    const company = await admin.post("/api/companies", { data: {
      name: `Test Studio ${Date.now()}`, location: "Islamabad", industry: "Education Software",
      description: "Build tools for synthetic schools and their education partners.",
      culture: "Interns work with a mentor and attend reviews each week.",
    } });
    expect(company.status()).toBe(201);
    const companySlug = (await company.json()).data.slug;
    expect((await admin.get(`/api/companies/${companySlug}`)).status()).toBe(200);
    expect((await admin.post("/api/internships", { data: { ...listing(ids.companyId, "Negative stipend"), stipend: -1 } })).status()).toBe(400);
    expect((await employer.post("/api/internships", { data: listing(ids.companyId, "Unauthorized publication", "PUBLISHED") })).status()).toBe(403);
    const draft = await employer.post("/api/internships", { data: listing(ids.companyId, "QA Listing") });
    expect(draft.status()).toBe(201);
    const row = (await draft.json()).data;
    const path = `/api/internships/${row.id}`;
    expect(row.companyId).toBe(ids.companyId);
    expect((await admin.get(path)).status()).toBe(404);
    expect((await otherEmployer.patch(path, { data: { title: "Different company" } })).status()).toBe(404);
    expect((await employer.patch(path, { data: { title: "QA Internship Listing" } })).status()).toBe(200);
    expect((await employer.patch(path, { data: { publicationStatus: "PUBLISHED" } })).status()).toBe(403);
    expect((await employer.patch(path, { data: { publicationStatus: "PENDING" } })).status()).toBe(200);
    expect((await employer.patch(path, { data: { title: "Change after review" } })).status()).toBe(409);
    expect((await admin.patch(path, { data: { publicationStatus: "PUBLISHED" } })).status()).toBe(200);
    expect((await admin.get(path)).status()).toBe(200);
    expect((await admin.delete(path)).status()).toBe(409);
    expect((await employer.patch(path, { data: { publicationStatus: "CLOSED" } })).status()).toBe(200);
    expect((await admin.get(path)).status()).toBe(404);
    expect((await admin.delete(path)).status()).toBe(200);
    expect((await admin.delete(path)).status()).toBe(404);
    expect((await admin.delete("/api/internships/frontend-web-intern")).status()).toBe(409);
  } finally {
    await Promise.all([admin.dispose(), employer.dispose(), otherEmployer.dispose()]);
  }
});

test("application and bookmark writes with concurrent duplicates, review, persistence and withdrawal", async () => {
  const admin = await signedIn("admin");
  const employer = await signedIn("employer-a");
  const student = await signedIn("student-a");
  try {
    const draft = await admin.post("/api/internships", { data: listing(ids.companyId, "Application QA listing", "PUBLISHED") });
    expect(draft.status()).toBe(201);
    const { data: row } = await draft.json();
    const input = {
      internshipId: row.id, confirmed: true,
      motivation: "I want to practise accessibility and contribute to an inclusive dashboard in a mentored team.",
    };
    expect((await student.post("/api/applications", { data: { ...input, internshipId: "invalid" } })).status()).toBe(400);
    expect((await student.post("/api/applications", { data: { ...input, internshipId: "ffffffffffffffffffffffff" } })).status()).toBe(409);
    expect((await student.post("/api/applications", { data: { ...input, motivation: "Too short" } })).status()).toBe(400);

    const saved = await student.post("/api/saved", { data: { internshipId: row.id } });
    expect(saved.status()).toBe(201);
    const bookmarkId = (await saved.json()).data.id;
    expect((await student.post("/api/saved", { data: { internshipId: row.id } })).status()).toBe(409);
    expect((await student.get("/api/saved")).status()).toBe(200);
    expect((await student.delete(`/api/saved/${bookmarkId}`)).status()).toBe(200);

    const results = await Promise.all([
      student.post("/api/applications", { data: input }),
      student.post("/api/applications", { data: input }),
    ]);
    expect(results.map((response) => response.status()).sort()).toEqual([201, 409]);
    const created = results.find((response) => response.status() === 201);
    if (!created) throw new Error("Expected one application submission to succeed.");
    const { data: application } = await created.json();
    const path = `/api/applications/${application.id}`;
    expect((await student.post("/api/applications", { data: input })).status()).toBe(409);
    expect((await student.patch(path, { data: { status: "ACCEPTED" } })).status()).toBe(403);
    expect((await employer.patch(path, { data: { status: "ACCEPTED" } })).status()).toBe(409);
    expect((await employer.patch(path, { data: { status: "UNDER_REVIEW" } })).status()).toBe(200);
    const renewed = await signedIn("student-a");
    try {
      expect((await (await renewed.get(path)).json()).data.status).toBe("UNDER_REVIEW");
    } finally { await renewed.dispose(); }
    expect((await student.patch(path, { data: { status: "WITHDRAWN" } })).status()).toBe(200);
    expect((await employer.patch(path, { data: { status: "SHORTLISTED" } })).status()).toBe(409);

    const second = await signedIn("student-b");
    const fixtureClient = new MongoClient(dbUrl);
    try {
      await fixtureClient.db().collection("Internship").updateOne({ _id: new ObjectId(row.id) }, { $set: { deadline: new Date("2020-01-01") } });
      expect((await second.get(`/api/internships/${row.id}`)).status()).toBe(200);
      expect((await second.post("/api/applications", { data: input })).status()).toBe(409);
      expect((await admin.patch(`/api/internships/${row.id}`, { data: { publicationStatus: "CLOSED" } })).status()).toBe(200);
      expect((await admin.delete(`/api/internships/${row.id}`)).status()).toBe(409);
      expect((await second.post("/api/applications", { data: input })).status()).toBe(409);
    } finally { await Promise.all([second.dispose(), fixtureClient.close()]); }
  } finally { await Promise.all([admin.dispose(), employer.dispose(), student.dispose()]); }
});

async function go(page: Page, path: string, heading: string | RegExp) {
  const response = await page.goto(path);
  expect(response?.status(), path).toBe(200);
  await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
}

test("public and student pages, responsive navigation, login feedback, and callbacks", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const views: [string, string | RegExp][] = [
    ["/", /Your first role/], ["/internships", "Find an internship"], ["/internships/frontend-web-intern", "Frontend Web Intern"],
    ["/companies", "Company directory"], ["/companies/cedarbyte-labs", "CedarByte Labs"], ["/about", "About InternBloom"],
    ["/login", "Welcome back."], ["/register?type=student", /Create your student account/], ["/register", "Create your account."], ["/register?type=employer", "Register your company."],
  ];
  for (const width of [375, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 930 });
    for (const [path, heading] of views) {
      await go(page, path, heading);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    }
    await go(page, "/", /Your first role/);
    await page.screenshot({ path: `test-results/evidence/home-${width}.png`, fullPage: true });
  }
  await page.setViewportSize({ width: 375, height: 930 });
  await page.getByRole("button", { name: "Menu" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Internships" })).toBeVisible();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Internships" }).click();
  await expect(page).toHaveURL(/\/internships$/);

  await go(page, "/login?callbackUrl=https%3A%2F%2Fexample.invalid", "Welcome back.");
  await page.getByLabel("Email address").fill("student-a@internbloom.example");
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Email or password is incorrect." })).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(`${origin}/dashboard`);
  await go(page, "/dashboard/profile", "Student profile");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile updated.", { exact: true })).toBeVisible();
  await go(page, "/dashboard/applications", "Applications");
  await expect(page.getByRole("table")).toBeVisible();
  await page.goto(`/dashboard/applications/${ids.studentBApplication}`);
  await expect(page.getByRole("heading", { level: 1, name: "This page has not bloomed" })).toBeVisible();
  await go(page, "/dashboard/saved", "Saved internships");
  await go(page, "/apply?internship=frontend-web-intern", "Apply for an internship");
  await page.goto("/dashboard");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await page.screenshot({ path: "test-results/evidence/student-375.png", fullPage: true });
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(`${origin}/`);
  await page.goto("/dashboard/saved");
  await expect(page).toHaveURL(/\/login\?callbackUrl=/);
  await page.getByLabel("Email address").fill("student-a@internbloom.example");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(`${origin}/dashboard/saved`);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(`${origin}/`);
  await expect.poll(async () => (await page.request.get("/api/profile")).status()).toBe(401);
  await go(page, "/register?type=student", /Create your student account/);
  await page.getByLabel("Full name").fill("Browser Registration QA");
  await page.getByLabel("Email address").fill(`browser-${Date.now()}@internbloom.example`);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Show password", exact: true }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide password", exact: true }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "password");
  await page.getByLabel("Confirm password", { exact: true }).fill("unmatched value");
  await page.getByRole("button", { name: "Create student account" }).click();
  await expect(page.getByText("The passwords do not match.", { exact: true })).toBeVisible();
  await page.getByLabel("Confirm password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create student account" }).click();
  await expect(page.getByText("Account created. Sign in to continue.", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("browser forms create, update, and delete an internship through Server Actions", async ({ page }) => {
  await credentials(page.request, "admin");
  await go(page, "/admin", "Platform overview");
  await go(page, "/admin/internships", "Internship listings");
  await go(page, "/admin/companies", "Companies");
  await go(page, "/admin/users", "Users");
  await go(page, "/admin/applications", "Applications");
  await page.goto(`/admin/applications/${ids.studentBApplication}`);
  await expect(page.getByRole("heading", { name: "Applicant details" })).toBeVisible();
  await go(page, "/admin/internships/new", "Create an internship");
  await page.getByLabel("Company", { exact: true }).selectOption(ids.companyId);
  await page.getByLabel("Internship title").fill("QA Browser Internship");
  await page.getByLabel("Field", { exact: true }).selectOption("Software Development");
  await page.getByLabel("City", { exact: true }).selectOption("Islamabad");
  await page.getByLabel("Work arrangement").selectOption("Hybrid");
  await page.getByLabel("Duration").fill("10 weeks");
  await page.getByLabel("Monthly stipend (PKR)").fill("30000");
  await page.getByLabel("Closing date").fill(new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10));
  await page.getByLabel("Role description").fill("Work with a mentor to improve a university career dashboard and its forms.");
  await page.getByLabel("Responsibilities").fill("Improve accessible forms");
  await page.getByLabel("Requirements").fill("Currently enrolled");
  await page.getByLabel("Skills").fill("React, TypeScript");
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page.getByText("Internship created.")).toBeVisible();
  await page.getByRole("link", { name: "Open record" }).click();
  await expect(page.getByRole("heading", { name: "QA Browser Internship" })).toBeVisible();
  await page.getByLabel("Internship title").fill("QA Browser Internship Revised");
  await page.getByRole("button", { name: "Save listing" }).click();
  await expect(page.getByRole("heading", { name: "QA Browser Internship Revised" })).toBeVisible();
  await expect(page.getByText("Internship updated.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Delete internship" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("button", { name: "Delete internship" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete internship" }).click();
  await expect(page.getByText("Internship deleted.", { exact: true })).toBeVisible();
  await expect(page.getByText("QA Browser Internship Revised", { exact: true })).toHaveCount(0);
  for (const width of [375, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 930 });
    await go(page, "/admin", "Platform overview");
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  }
  await page.screenshot({ path: "test-results/evidence/admin-1440.png", fullPage: true });
});

test("student and employer browser forms save, apply, review, and withdraw", async ({ browser, page }) => {
  const admin = await signedIn("admin");
  const employer = await browser.newContext({ baseURL, viewport: { width: 768, height: 930 } });
  try {
    const title = `Student Browser QA Listing ${Date.now()}`;
    const seeded = await admin.post("/api/internships", { data: listing(ids.companyId, title, "PUBLISHED") });
    expect(seeded.status()).toBe(201);
    const { data: row } = await seeded.json();
    await credentials(page.request, "student-a");
    await go(page, `/internships/${row.slug}`, title);
    await page.getByRole("button", { name: "Save internship" }).click();
    await expect(page.getByRole("button", { name: "Remove saved internship" })).toBeVisible();
    await go(page, "/dashboard/saved", "Saved internships");
    await expect(page.getByRole("link", { name: title, exact: true })).toBeVisible();
    await go(page, `/apply?internship=${row.slug}`, "Apply for an internship");
    await expect(page.getByText("Areeba Khan", { exact: true })).toBeVisible();
    await page.getByLabel("Why are you interested in this role?").fill("I want to support the career portal and practise creating more accessible application forms.");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Submit application" }).click();
    await page.getByRole("link", { name: "View application", exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard\/applications\/[a-f0-9]{24}$/);
    const applicationId = page.url().split("/").at(-1);
    await expect(page.getByText("Submitted", { exact: true }).first()).toBeVisible();

    await credentials(employer.request, "employer-a");
    const employerPage = await employer.newPage();
    await go(employerPage, "/employer/company", "Company profile");
    await go(employerPage, "/employer/internships", "Internship listings");
    await go(employerPage, "/employer/internships/new", "Create an internship");
    await go(employerPage, "/employer/applications", "Applicants");
    await go(employerPage, `/employer/applications/${applicationId}`, title);
    await employerPage.getByLabel("Next status").selectOption("UNDER_REVIEW");
    await employerPage.getByRole("button", { name: "Update status" }).click();
    await expect(employerPage.getByText("Under review", { exact: true }).first()).toBeVisible();
    await expect.poll(() => employerPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    await employerPage.screenshot({ path: "test-results/evidence/employer-768.png", fullPage: true });

    await page.reload();
    await expect(page.getByText("Under review", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "Withdraw application" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Withdraw application" }).click();
    await expect(page.getByText("Withdrawn", { exact: true }).first()).toBeVisible();
  } finally {
    await admin.dispose();
    await employer.close();
  }
});
