import Link from "next/link";
import ApplicationTracker from "@/components/ApplicationTracker";
import { Stats, WorkspaceHeading } from "@/components/dashboard/WorkspaceShell";
import { requirePage } from "@/lib/auth";
import { applicationsFor } from "@/lib/applications";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Student dashboard" };

export default async function StudentDashboard() {
  const actor = await requirePage("USER");
  const [applications, saved] = await Promise.all([
    applicationsFor(actor), prisma.savedInternship.count({ where: { userId: actor.id } }),
  ]);
  return <>
    <WorkspaceHeading title={`Welcome, ${actor.name.split(" ")[0]}`} description="Keep track of your shortlist and the applications you’ve sent.">
      <Link href="/internships" className="btn btn-primary">Browse internships</Link>
    </WorkspaceHeading>
    <Stats items={[
      ["Total applications", applications.length],
      ["Submitted", applications.filter((row) => row.status === "SUBMITTED").length],
      ["Under review", applications.filter((row) => row.status === "UNDER_REVIEW").length],
      ["Shortlisted or accepted", applications.filter((row) => ["SHORTLISTED", "ACCEPTED"].includes(row.status)).length],
      ["Saved internships", saved],
    ]} />
    <section className="mt-8">
      <Link href="/dashboard/profile#cv" className="mb-4 inline-flex text-sm font-semibold text-leaf underline">Import details from your CV</Link>
      <div className="section-top"><h2>Recent applications</h2><Link href="/dashboard/applications">View history →</Link></div>
      <ApplicationTracker rows={applications.slice(0, 5)} area="dashboard" />
    </section>
  </>;
}
