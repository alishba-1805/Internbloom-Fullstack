import Link from "next/link";
import ApplicationTracker from "@/components/ApplicationTracker";
import { Stats, WorkspaceHeading } from "@/components/dashboard/WorkspaceShell";
import { applicationFields } from "@/lib/applications";
import { requirePage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Employer dashboard" };

export default async function EmployerDashboard() {
  const user = await requirePage("EMPLOYER");
  if (!user.companyId) return <>
    <WorkspaceHeading title="Employer workspace" />
    <p className="card">Ask an administrator to assign your company before managing internships.</p>
  </>;
  const companyId = user.companyId;
  const [company, listings, published, pending, applicants, recent] = await Promise.all([
    prisma.company.findUnique({ where: { id: companyId }, select: { name: true } }),
    prisma.internship.count({ where: { companyId } }),
    prisma.internship.count({ where: { companyId, publicationStatus: "PUBLISHED" } }),
    prisma.internship.count({ where: { companyId, publicationStatus: "PENDING" } }),
    prisma.application.count({ where: { internship: { companyId } } }),
    prisma.application.findMany({ where: { internship: { companyId } }, select: applicationFields, orderBy: { submittedAt: "desc" }, take: 5 }),
  ]);
  return <>
    <WorkspaceHeading title={company?.name ?? "Employer workspace"} description="Review candidates and manage your company’s opportunities.">
      <Link href="/employer/internships/new" className="btn btn-primary">Create internship</Link>
    </WorkspaceHeading>
    <Stats items={[["Listings", listings], ["Published", published], ["In moderation", pending], ["Applications", applicants]]} />
    <section className="mt-8">
      <div className="section-top"><h2>Recent applicants</h2><Link href="/employer/applications">View applicants →</Link></div>
      <ApplicationTracker area="employer" rows={recent} />
    </section>
  </>;
}
