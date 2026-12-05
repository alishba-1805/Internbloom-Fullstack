import Link from "next/link";
import { notFound } from "next/navigation";
import CompanyEditor from "@/components/dashboard/CompanyEditor";
import { WorkspaceHeading } from "@/components/dashboard/WorkspaceShell";
import { requirePage } from "@/lib/auth";
import { companyFields } from "@/lib/internships";
import { prisma } from "@/lib/prisma";
import { validId } from "@/lib/validation";

export const metadata = { title: "Edit company" };

export default async function CompanyEdit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePage("ADMIN", `/admin/companies/${id}`);
  if (!validId(id)) notFound();
  const company = await prisma.company.findUnique({ where: { id: id.toLowerCase() }, select: companyFields });
  if (!company) notFound();
  return <>
    <Link href="/admin/companies" className="text-sm font-semibold text-leaf hover:underline">← Companies</Link>
    <WorkspaceHeading title={company.name} description={company.industry}>
      <Link href={`/companies/${company.slug}`} className="btn btn-secondary">View public profile</Link>
    </WorkspaceHeading>
    <CompanyEditor company={company} />
  </>;
}
