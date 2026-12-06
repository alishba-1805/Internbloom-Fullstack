import { cache } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { removeBookmark, saveOpportunity } from "@/app/actions/mutations";
import CompanyLogo from "@/components/CompanyLogo";
import FieldBadge from "@/components/FieldBadge";
import InternshipCard from "@/components/InternshipCard";
import ActionForm from "@/components/forms/ActionForm";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { listingFields, openListings, publicListing } from "@/lib/internships";
import { AppError } from "@/lib/errors";
import { displayDate, formatStipend } from "@/lib/format";

type Props = { params: Promise<{ id: string }> };

const readListing = cache(async (id: string) => {
  try {
    return await publicListing(id);
  } catch (error) {
    if (error instanceof AppError && [400, 404].includes(error.status)) notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: Props) {
  const row = await readListing((await params).id);
  return { title: `${row.title} at ${row.company.name}`, description: row.description };
}

export default async function InternshipPage({ params }: Props) {
  const row = await readListing((await params).id);
  const [user, related] = await Promise.all([
    getCurrentUser(),
    prisma.internship.findMany({
      where: { ...openListings(), field: row.field, id: { not: row.id } },
      select: listingFields, take: 3, orderBy: { postedDate: "desc" },
    }),
  ]);
  const [bookmark, application] = user?.role === "USER" ? await Promise.all([
    prisma.savedInternship.findUnique({ where: { userId_internshipId: { userId: user.id, internshipId: row.id } }, select: { id: true } }),
    prisma.application.findUnique({ where: { userId_internshipId: { userId: user.id, internshipId: row.id } }, select: { id: true } }),
  ]) : [null, null];
  const open = row.deadline >= new Date();
  const apply = `/apply?internship=${row.slug}`;

  return <>
    <header className="page-band">
      <div className="container-page space-y-5 py-9 md:py-12">
        <Link href="/internships" className="text-sm font-semibold text-leaf hover:underline">← All internships</Link>
        <div className="flex flex-wrap items-center gap-5">
          <CompanyLogo company={row.company} size={68} />
          <div><FieldBadge field={row.field} />
            <h1 className="mt-2 font-display text-4xl text-forest">{row.title}</h1>
            <Link href={`/companies/${row.company.slug}`} className="text-muted hover:underline">{row.company.name}</Link>
          </div>
        </div>
      </div>
    </header>
    <div className="container-page page-section section-grid grid items-start lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <article className="role-detail-content space-y-7 md:pr-8">
        <section><h2 className="detail-title">About the role</h2><p className="leading-7">{row.description}</p></section>
        {[{ title: "Responsibilities", items: row.responsibilities }, { title: "Requirements", items: row.requirements }].map(({ title, items }) => (
          <section key={title}><h2 className="detail-title">{title}</h2>
            <ul className="list-disc space-y-2 pl-5">{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
          </section>
        ))}
        <section><h2 className="detail-title">Skills</h2>
          <ul className="flex flex-wrap gap-2">{row.skills.map(({ skill }) => <li className="skill-tag" key={skill.name}>{skill.name}</li>)}</ul>
        </section>
      </article>
      <aside className="card role-detail-aside space-y-4">
        <h2 className="detail-title">Internship details</h2>
        <dl className="space-y-2 text-sm">
          {[
            ["Location", row.location], ["Arrangement", row.workMode], ["Duration", row.duration],
            ["Stipend", formatStipend(row.stipend)], ["Posted", displayDate(row.postedDate)],
            ["Deadline", displayDate(row.deadline)], ["Applications", open ? "Open" : "Deadline passed"],
          ].map(([key, value]) => <div key={key} className="flex justify-between gap-3 border-b border-line pb-2">
            <dt className="text-muted">{key}</dt><dd className="text-right font-medium">{value}</dd>
          </div>)}
        </dl>
        {application ? <Link href={`/dashboard/applications/${application.id}`} className="btn btn-primary">View your application</Link>
          : open && (!user || user.role === "USER") && <Link href={apply} className="btn btn-primary">Apply now</Link>}
        {user?.role === "USER" && (open || bookmark) && <ActionForm key={bookmark?.id ?? "save"} action={bookmark ? removeBookmark : saveOpportunity}
          label={bookmark ? "Remove saved internship" : "Save internship"} secondary>
          <input type="hidden" name="id" value={bookmark?.id ?? row.id} />
        </ActionForm>}
      </aside>
    </div>
    {related.length > 0 && <section className="container-page page-section">
      <div className="section-top"><h2>More in {row.field}</h2></div>
      <div className="grid gap-5 md:grid-cols-3">{related.map((item) => <InternshipCard internship={item} key={item.id} />)}</div>
    </section>}
  </>;
}
