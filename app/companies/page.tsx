import CareerCube from "@/components/CareerCube";
import CompanyCard from "@/components/CompanyCard";
import PageHeader from "@/components/PageHeader";
import { publicCompanies } from "@/lib/companies";

export const metadata = { title: "Companies", description: "Explore company profiles and open internship opportunities." };

export default async function CompaniesPage() {
  const companies = await publicCompanies();
  return <div className="page-stage">
    <div className="geometry-layer"><CareerCube ambient /></div>
    <PageHeader width="medium" title="Company directory" description="Get to know the teams, their work, and the internships they offer. Companies are fictional demonstration records." />
    <div className="container-page page-medium page-section">
      {companies.length ? <div className="company-directory">
        {companies.map((company) => <CompanyCard key={company.id} company={company} internshipCount={company._count.internships} />)}
      </div> : <p className="card text-muted">There are no company profiles yet.</p>}
    </div>
  </div>;
}
