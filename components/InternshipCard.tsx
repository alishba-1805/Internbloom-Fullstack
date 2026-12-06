import Link from "next/link";
import FieldBadge from "@/components/FieldBadge";
import CompanyLogo from "@/components/CompanyLogo";
import { formatStipend } from "@/lib/format";
import type { Listing } from "@/lib/internships";

export default function InternshipCard({ internship }: { internship: Listing }) {
  return (
    <article className="card opportunity-card flex h-full flex-col">
      <div className="opportunity-company flex items-center gap-3">
        <CompanyLogo company={internship.company} />
        <p className="text-sm font-medium text-muted">{internship.company.name}</p>
      </div>
      <h3 className="mt-4 text-xl font-semibold leading-snug text-forest">
        <Link className="hover:underline" href={`/internships/${internship.slug}`}>{internship.title}</Link>
      </h3>
      <p className="mt-2 text-sm text-muted">{internship.location} · {internship.workMode} · {internship.duration}</p>
      <div className="mt-4"><FieldBadge field={internship.field} /></div>
      <ul aria-label="Skills" className="mt-4 flex flex-wrap gap-2">
        {internship.skills.slice(0, 3).map(({ skill }) => (
          <li key={skill.name} className="rounded-md border border-line px-2 py-1 text-xs text-muted">{skill.name}</li>
        ))}
      </ul>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
        <p className="text-sm font-semibold text-forest">{formatStipend(internship.stipend)}</p>
        <Link href={`/internships/${internship.slug}`} aria-label={`View details for ${internship.title}`} className="text-sm font-semibold text-leaf hover:underline">View role →</Link>
      </div>
    </article>
  );
}
