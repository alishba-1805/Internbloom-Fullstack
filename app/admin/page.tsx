import Link from "next/link";
import ApplicationTracker from "@/components/ApplicationTracker";
import { Stats, WorkspaceHeading } from "@/components/dashboard/WorkspaceShell";
import { applicationFields } from "@/lib/applications";
import { requirePage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Administration" };

export default async function AdminDashboard() {
  await requirePage("ADMIN");
  const [users, companies, internships, published, pending, applications, recent] = await Promise.all([
    prisma.user.count(), prisma.company.count(), prisma.internship.count(),
    prisma.internship.count({ where: { publicationStatus: "PUBLISHED" } }),
    prisma.internship.count({ where: { publicationStatus: "PENDING" } }),
    prisma.application.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.application.findMany({ take: 5, select: applicationFields, orderBy: { submittedAt: "desc" } }),
  ]);
  return <>
    <WorkspaceHeading title="Platform overview" description="Monitor internship moderation, accounts, and applications across InternBloom.">
      <Link href="/admin/internships/new" className="btn btn-primary">Create internship</Link>
    </WorkspaceHeading>
    <Stats items={[
      ["Users", users], ["Companies", companies], ["Internships", internships], ["Published", published],
      ["Pending moderation", pending], ["Applications", applications.reduce((n, group) => n + group._count._all, 0)],
    ]} />
    <section className="mt-8">
      <div className="section-top"><h2>Recent applications</h2><Link href="/admin/applications">View all →</Link></div>
      <ApplicationTracker rows={recent} area="admin" />
    </section>
  </>;
}
