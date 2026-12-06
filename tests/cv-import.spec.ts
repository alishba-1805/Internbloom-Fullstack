import { expect, request, test, type APIRequestContext } from "@playwright/test";
import { crc32 } from "node:zlib";
import { randomBytes } from "node:crypto";
import { MongoClient } from "mongodb";

const origin = process.env.INTERNBLOOM_TEST_URL || "http://localhost:3000";
const database = process.env.INTERNBLOOM_TEST_DATABASE_URL || "mongodb://127.0.0.1:27841/internbloom_test?replicaSet=internbloom-local";
const pdfType = "application/pdf";
const wordType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function pdf(lines: string[]) {
  const content = ["BT /F1 12 Tf 45 744 Td 18 TL", ...lines.map(line => `(${line}) Tj T*`), "ET"].join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Count 1 /Kids [3 0 R] >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let source = "%PDF-1.4\n";
  const offsets = [0];
  for (const [index, object] of objects.entries()) {
    offsets.push(source.length);
    source += `${index + 1} 0 obj\n${object}\nendobj\n`;
  }
  const xref = source.length;
  source += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) source += `${String(offset).padStart(10, "0")} 00000 n \n`;
  return Buffer.from(source + `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
}

function docx(lines: string[], extra: Record<string, string> = {}) {
  const entries = {
    "[Content_Types].xml": '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>',
    "word/document.xml": '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
      lines.map(line => `<w:p><w:r><w:t>${line}</w:t></w:r></w:p>`).join("") + "</w:body></w:document>",
    ...extra,
  };
  const localParts: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;
  for (const [name, source] of Object.entries(entries)) {
    const file = Buffer.from(name);
    const content = Buffer.from(source);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50);
    local.writeUInt16LE(20, 4);
    local.writeUInt32LE(crc32(content), 14);
    local.writeUInt32LE(content.length, 18);
    local.writeUInt32LE(content.length, 22);
    local.writeUInt16LE(file.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt32LE(crc32(content), 16);
    central.writeUInt32LE(content.length, 20);
    central.writeUInt32LE(content.length, 24);
    central.writeUInt16LE(file.length, 28);
    central.writeUInt32LE(offset, 42);
    localParts.push(local, file, content);
    directory.push(central, file);
    offset += local.length + file.length + content.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(Object.keys(entries).length, 8);
  end.writeUInt16LE(Object.keys(entries).length, 10);
  end.writeUInt32LE(directory.reduce((size, part) => size + part.length, 0), 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...localParts, ...directory, end]);
}

async function signIn(context: APIRequestContext, email: string, password: string) {
  const { csrfToken } = await (await context.get("/api/auth/csrf")).json();
  await context.post("/api/auth/callback/credentials", {
    maxRedirects: 0, form: { csrfToken, email, password, callbackUrl: origin + "/workspace" },
  });
}

test("CV preview, bounded parsing, approved profile persistence and role isolation", async ({ browser }) => {
  const dbUrl = new URL(database);
  expect(dbUrl.hostname).toBe("127.0.0.1");
  expect(dbUrl.pathname).toBe("/internbloom_test");
  expect(["127.0.0.1", "localhost"]).toContain(new URL(origin).hostname);
  const client = new MongoClient(database);
  const db = client.db();
  const admin = await db.collection("User").findOne({ email: "admin@internbloom.example" }, { projection: { _id: 1 } });
  const demoPassword = process.env.DEMO_ACCOUNT_PASSWORD || "LocalBloom!2026";
  const guest = await request.newContext({ baseURL: origin, extraHTTPHeaders: { Origin: origin } });
  const student = await browser.newContext({ baseURL: origin, extraHTTPHeaders: { Origin: origin } });
  const email = `cv-qa-${randomBytes(9).toString("hex")}@internbloom.example`;
  const password = randomBytes(24).toString("base64url");

  try {
    await signIn(guest, "admin@internbloom.example", demoPassword);
    const adminProfile = await (await guest.get("/api/profile")).json();
    expect(adminProfile.data.id).toBe(String(admin?._id));
    const upload = (context: APIRequestContext, bytes: Buffer, type = pdfType, site = origin) =>
      context.post("/api/profile/cv", { data: bytes, headers: { "Content-Type": type, Origin: site } });
    const document = pdf(["Full name: Hana Sample", "University: Demo University", "Degree: BS Computer Science", "Semester: 4", "Email: wrong@example.com", "Role: ADMIN"]);
    expect((await upload(guest, document)).status()).toBe(403);
    expect((await upload(student.request, document)).status()).toBe(401);
    const registration = await student.request.post("/api/register", { data: { email, password, confirmPassword: password, name: "Synthetic Student" } });
    expect(registration.status()).toBe(201);
    await signIn(student.request, email, password);
    expect((await upload(student.request, document, pdfType, "https://unrelated.example")).status()).toBe(403);

    const parsed = await upload(student.request, document);
    expect(parsed.status()).toBe(200);
    expect((await parsed.json()).data).toEqual({ name: "Hana Sample", university: "Demo University", degree: "BS Computer Science", semester: "4" });
    const partial = await upload(student.request, docx(["Degree: BS Computing", "Degree: BS Physics", "Semester: 5"]), wordType);
    expect((await partial.json()).data).toEqual({ semester: "5" });
    expect((await upload(student.request, docx(["Semester: 5"], { "word/vbaProject.bin": "unusable" }), wordType)).status()).toBe(422);
    expect((await upload(student.request, pdf([]))).status()).toBe(422);
    expect((await upload(student.request, Buffer.from("%PDF-malformed"))).status()).toBe(422);
    expect((await upload(student.request, Buffer.from("MZ"), pdfType)).status()).toBe(415);
    expect((await upload(student.request, Buffer.alloc(2 * 1024 * 1024 + 1))).status()).toBe(413);
    expect((await db.collection("User").findOne({ email }))?.name).toBe("Synthetic Student");

    const page = await student.newPage();
    await page.goto("/dashboard/profile");
    await page.getByLabel("CV file").setInputFiles({ name: "synthetic.pdf", mimeType: pdfType, buffer: document });
    await page.getByRole("button", { name: "Review CV suggestions" }).click();
    await expect(page.getByRole("group", { name: "Suggested profile details" })).toBeVisible();
    await expect(page.getByLabel("Full name", { exact: true })).toHaveValue("Synthetic Student");
    await page.getByRole("checkbox", { name: /Full name/ }).uncheck();
    await page.getByRole("button", { name: "Copy selected fields" }).click();
    await expect(page.getByLabel("Full name", { exact: true })).toHaveValue("Synthetic Student");
    await page.getByLabel("University", { exact: true }).fill("Corrected University");
    await page.getByRole("button", { name: "Save profile", exact: true }).click();
    await expect(page.getByText("Profile updated.", { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("University", { exact: true })).toHaveValue("Corrected University");
    const verified = await (await student.request.get("/api/profile")).json();
    expect(verified.data).toMatchObject({ email, name: "Synthetic Student", role: "USER", university: "Corrected University", degree: "BS Computer Science", semester: 4 });
    const adminAfter = await db.collection("User").findOne({ _id: admin?._id }, { projection: { role: 1, university: 1 } });
    expect(adminAfter?.role).toBe("ADMIN");
    expect(adminAfter?.university).not.toBe("Corrected University");
    await page.goto("/apply?internship=mobile-app-intern");
    await expect(page.getByText("Corrected University", { exact: true })).toBeVisible();
  } finally {
    await student.close();
    await guest.dispose();
    await db.collection("User").deleteOne({ email, role: "USER" });
    await client.close();
  }
});
