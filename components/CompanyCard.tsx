import Link from "next/link";
import CompanyLogo from "@/components/CompanyLogo";
import type { CompanySummary } from "@/lib/internships";

export default function CompanyCard({ company, internshipCount }: { company: CompanySummary; internshipCount: number }) {
  return (
    <article className="card opportunity-card company-card flex h-full flex-col">
      <CompanyLogo company={company} size={58} />
      <h3 className="mt-4 text-xl font-semibold text-forest"><Link className="hover:underline" href={`/companies/${company.slug}`}>{company.name}</Link></h3>
      <p className="mt-1 text-sm text-muted">{company.industry} · {company.location}</p>
      <p className="mt-3 text-sm leading-6">{company.description}</p>
      <Link href={`/companies/${company.slug}`} className="mt-auto pt-5 text-sm font-semibold text-leaf hover:underline">
        {internshipCount} open {internshipCount === 1 ? "role" : "roles"} · Company profile →
      </Link>
    </article>
  );
}
