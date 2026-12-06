import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import CompanyLogo from "@/components/CompanyLogo";
import InternshipCard from "@/components/InternshipCard";
import { publicCompany } from "@/lib/companies";
import { AppError } from "@/lib/errors";

type Props = { params: Promise<{ id: string }> };

const readCompany = cache(async (id: string) => {
  try {
    return await publicCompany(id);
  } catch (error) {
    if (error instanceof AppError && [400, 404].includes(error.status)) notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: Props) {
  const company = await readCompany((await params).id);
  return { title: company.name, description: company.description };
}

export default async function CompanyPage({ params }: Props) {
  const company = await readCompany((await params).id);
  return <>
    <header className="page-band company-profile-band">
      <div className="container-page space-y-5 py-9 md:py-12">
        <Link href="/companies" className="text-sm font-semibold text-leaf hover:underline">← All companies</Link>
        <div className="flex flex-wrap items-center gap-5">
          <CompanyLogo company={company} size={80} />
          <div><h1 className="font-display text-4xl text-forest">{company.name}</h1>
            <p className="mt-2 text-muted">{company.industry} · {company.location}</p></div>
        </div>
      </div>
    </header>
    <div className="container-page company-profile-about page-section section-grid grid md:grid-cols-2">
      <section><h2 className="detail-title">About the company</h2><p className="leading-7">{company.description}</p></section>
      <section><h2 className="detail-title">Working environment</h2><p className="leading-7">{company.culture}</p></section>
    </div>
    <section className="container-page page-section">
      <div className="section-top"><h2>Open internships</h2></div>
      {company.internships.length ?
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {company.internships.map((row) => <InternshipCard key={row.id} internship={row} />)}
        </div> : <p className="card text-muted">This company has no open internships right now.</p>}
    </section>
  </>;
}
