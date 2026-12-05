import Link from "next/link";
import CompanyEditor from "@/components/dashboard/CompanyEditor";
import { WorkspaceHeading } from "@/components/dashboard/WorkspaceShell";
import { requirePage } from "@/lib/auth";
import { companyFields } from "@/lib/internships";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Employer company profile" };

export default async function EmployerCompany() {
  const actor = await requirePage("EMPLOYER", "/employer/company");
  const company = actor.companyId ? await prisma.company.findUnique({ where: { id: actor.companyId }, select: companyFields }) : null;
  return <>
    <WorkspaceHeading title="Company profile" description="Give students a clear view of your team and its working environment.">
      {company && <Link className="btn btn-secondary" href={`/companies/${company.slug}`}>View public profile</Link>}
    </WorkspaceHeading>
    {company ? <CompanyEditor company={company} /> : <p className="card">Ask an administrator to assign your company.</p>}
  </>;
}
