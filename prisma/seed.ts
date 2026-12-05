import { PrismaClient, type ApplicationStatus, type Role } from "@prisma/client";
import { hash } from "bcryptjs";
import { companies } from "./seed-data/companies";
import { internships } from "./seed-data/internships";
import type { Company, Internship } from "./seed-data/types";

const db = new PrismaClient();
const companiesToSeed: Company[] = [...companies,
  { id: "tamarind-systems", name: "Tamarind Systems", location: "Karachi", industry: "Logistics Software",
    logo: "", description: "A studio building better scheduling and tracking tools for local delivery teams.",
    culture: "Interns pair with an engineer and write a short handover for every improvement." },
  { id: "gulmohar-research", name: "Gulmohar Research", location: "Islamabad", industry: "Research and Design",
    logo: "", description: "An independent team that helps education and community organisations understand the people they serve.",
    culture: "Interns join weekly reviews and learn to present findings in everyday language." },
];

const added: Pick<Internship, "id" | "title" | "companyId" | "field" | "location" | "workMode" | "skills" | "description">[] = [
  { id: "platform-support-intern", title: "Platform Support Intern", companyId: "tamarind-systems", field: "Software Development", location: "Karachi", workMode: "Hybrid", skills: ["Linux", "Node.js", "Git"], description: "Help maintain an internal support dashboard and write troubleshooting guides for dispatch teams." },
  { id: "logistics-analytics-intern", title: "Logistics Analytics Intern", companyId: "tamarind-systems", field: "Data Science and AI", location: "Karachi", workMode: "Remote", skills: ["Python", "SQL", "Data Visualization"], description: "Summarise weekly delivery performance and investigate unusual patterns in a synthetic dataset." },
  { id: "operations-audit-intern", title: "Operations Audit Intern", companyId: "tamarind-systems", field: "Business and Finance", location: "Karachi", workMode: "On-site", skills: ["Spreadsheets", "Documentation", "Reporting"], description: "Compare sample delivery records against internal procedures and organise findings for the operations lead." },
  { id: "education-research-intern", title: "Education Research Intern", companyId: "gulmohar-research", field: "UI/UX Design", location: "Islamabad", workMode: "Hybrid", skills: ["User Research", "Interviewing", "Figma"], description: "Prepare interview guides and synthesise feedback for a university advising project." },
  { id: "community-content-intern", title: "Community Content Intern", companyId: "gulmohar-research", field: "Marketing", location: "Islamabad", workMode: "Remote", skills: ["Copywriting", "Accessibility", "Canva"], description: "Turn research findings into accessible briefs and short posts for students and volunteers." },
  { id: "research-dashboard-intern", title: "Research Dashboard Intern", companyId: "gulmohar-research", field: "Software Development", location: "Islamabad", workMode: "Hybrid", skills: ["React", "TypeScript", "Testing"], description: "Improve an internal reporting dashboard and work with researchers to validate how it presents survey results." },
];

const accounts: { key: string; name: string; role: Role; company?: string }[] = [
  { key: "admin", name: "Demo Administrator", role: "ADMIN" },
  { key: "student-a", name: "Areeba Khan", role: "USER" },
  { key: "student-b", name: "Mahnoor Ali", role: "USER" },
  { key: "employer-a", name: "CedarByte Recruiter", role: "EMPLOYER", company: "cedarbyte-labs" },
  { key: "employer-b", name: "FalconShield Recruiter", role: "EMPLOYER", company: "falconshield-cyber" },
];

async function main() {
  const target = new URL(process.env.DATABASE_URL ?? "");
  if (!["/internbloom_fullstack", "/internbloom_test"].includes(target.pathname)) {
    throw new Error("Use a dedicated internbloom_fullstack or internbloom_test database.");
  }
  const local = target.protocol === "mongodb:" && ["localhost", "127.0.0.1", "[::1]"].includes(target.hostname);
  const studentPassword = process.env.DEMO_ACCOUNT_PASSWORD;
  const employerPassword = process.env.DEMO_EMPLOYER_PASSWORD || (local ? studentPassword : undefined);
  const adminPassword = process.env.DEMO_ADMIN_PASSWORD || (local ? studentPassword : undefined);
  const secrets = [studentPassword, employerPassword, adminPassword];
  for (const secret of secrets) {
    if (!secret || secret.length < 12 || Buffer.byteLength(secret) > 72) {
      throw new Error("Set the demo passwords to at least 12 characters and at most 72 UTF-8 bytes.");
    }
  }
  if (!local && new Set(secrets).size !== 3) throw new Error("Hosted demo passwords must differ between roles.");
  const passwords = { USER: studentPassword!, EMPLOYER: employerPassword!, ADMIN: adminPassword! };
  const companyIds = new Map<string, string>();
  for (const { id: slug, logo, ...values } of companiesToSeed) {
    const company = await db.company.upsert({
      where: { slug }, update: {}, create: { ...values, slug, logoUrl: logo.startsWith("/logos/") ? logo : null },
    });
    companyIds.set(slug, company.id);
  }

  const now = new Date();
  const dateOffset = (days: number) => new Date(now.getTime() + days * 86_400_000);
  const rows: Internship[] = [...internships, ...added.map((row) => ({
    ...row, duration: "10 weeks", stipend: 32000, postedDate: "", deadline: "",
    responsibilities: ["Pair with your mentor on a weekly deliverable", "Document results and share them at the team review"],
    requirements: ["Currently enrolled at a university", "Show a coursework or personal project relevant to the role"],
  }))];
  const internshipIds = new Map<string, string>();
  for (const [index, row] of rows.entries()) {
    const { id: slug, companyId: companySlug, skills, postedDate, deadline, ...values } = row;
    const companyId = companyIds.get(companySlug);
    if (!companyId) throw new Error("Missing seed company.");
    const publicationStatus = index === 2 ? "DRAFT" : index === 5 ? "PENDING" : index === 17 ? "CLOSED" : "PUBLISHED";
    const posted = postedDate ? new Date(postedDate) : dateOffset(index - rows.length);
    const originalDeadline = new Date(`${deadline}T23:59:59.999+05:00`);
    const futureDemoDeadline = dateOffset(35 + index).toISOString().slice(0, 10);
    const due = originalDeadline > now ? originalDeadline : new Date(`${futureDemoDeadline}T23:59:59.999+05:00`);
    let internship = await db.internship.findUnique({ where: { slug }, select: { id: true } });
    if (!internship) {
      const links = [];
      for (const name of skills) {
        const key = name.toLowerCase();
        const skill = await db.skill.upsert({ where: { key }, update: {}, create: { key, name }, select: { id: true } });
        links.push({ skillId: skill.id });
      }
      internship = await db.internship.create({
        data: { ...values, slug, companyId, postedDate: posted, deadline: due, publicationStatus, skills: { create: links } },
        select: { id: true },
      });
    }
    internshipIds.set(slug, internship.id);
  }

  for (const account of accounts) {
    const email = `${account.key}@internbloom.example`;
    const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) continue;
    const student = account.role === "USER";
    const examples: [string, ApplicationStatus[]][] = !student ? [] : account.key === "student-a" ? [
      ["frontend-web-intern", ["SUBMITTED", "UNDER_REVIEW"]],
      ["data-analyst-intern", ["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED"]],
    ] : [
      ["frontend-web-intern", ["SUBMITTED"]],
      ["soc-analyst-intern", ["SUBMITTED", "UNDER_REVIEW", "ACCEPTED"]],
    ];
    const applications = examples.map(([slug, statuses]) => {
      const internshipId = internshipIds.get(slug);
      if (!internshipId) throw new Error("Missing sample internship.");
      return {
        internshipId, fullName: account.name, email, university: "Demo University",
        degree: "BS Computer Science", semester: 5,
        motivation: "I would like to apply my coursework in a mentored setting and contribute to a practical team project.",
        status: statuses[statuses.length - 1], history: statuses.map((status, index) => ({ status, at: dateOffset(index - 5) })),
        submittedAt: dateOffset(-5),
      };
    });
    await db.user.create({ data: {
      email, name: account.name, role: account.role, passwordHash: await hash(passwords[account.role], 12),
      companyId: account.company ? companyIds.get(account.company) : undefined,
      university: student ? "Demo University" : null,
      degree: student ? "BS Computer Science" : null,
      semester: student ? 5 : null,
      ...(student ? {
        applications: { create: applications },
        saved: { create: applications.map(({ internshipId }) => ({ internshipId })) },
      } : {}),
    }, select: { id: true } });
  }
  const counts = await Promise.all([db.company.count(), db.internship.count(), db.skill.count(), db.user.count(), db.application.count(), db.savedInternship.count()]);
  console.log(`Database totals: ${counts[0]} companies, ${counts[1]} internships, ${counts[2]} skills, ${counts[3]} users, ${counts[4]} applications, ${counts[5]} saved records.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error && error.name === "Error" ? error.message : "Demo seed failed. Check the project database configuration.");
  process.exitCode = 1;
}).finally(() => db.$disconnect());
