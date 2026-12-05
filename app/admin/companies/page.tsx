import Link from "next/link";
import CompanyEditor from "@/components/dashboard/CompanyEditor";
import { WorkspaceHeading } from "@/components/dashboard/WorkspaceShell";
import { requirePage } from "@/lib/auth";
import { publicCompanies } from "@/lib/companies";

export const metadata = { title: "Manage companies" };

export default async function AdminCompanies() {
  await requirePage("ADMIN", "/admin/companies");
  const companies = await publicCompanies();
  return <>
    <WorkspaceHeading title="Companies" description="Review company profiles, add a company, or edit an existing record." />
    {companies.length ? <div className="table-frame mb-6" role="region" aria-label="Companies" tabIndex={0}>
      <table>
        <thead><tr><th scope="col">Company</th><th scope="col">City</th><th scope="col">Open listings</th><th scope="col">Profile</th></tr></thead>
        <tbody>{companies.map((company) => <tr key={company.id}>
          <td><strong>{company.name}</strong><div className="text-xs text-muted">{company.industry}</div></td>
          <td>{company.location}</td><td>{company._count.internships}</td>
          <td><Link href={`/admin/companies/${company.id}`} className="font-semibold text-leaf underline">Edit profile</Link></td>
        </tr>)}</tbody>
      </table>
    </div> : <p className="card mb-6 text-muted">No companies have been added.</p>}
    <CompanyEditor />
  </>;
}
