import Link from "next/link";
import ApplicationForm from "@/components/ApplicationForm";
import CompanyLogo from "@/components/CompanyLogo";
import type { Actor } from "@/lib/auth";
import type { Listing } from "@/lib/internships";
import { displayDate } from "@/lib/format";

export default function ApplicationWorkspace({ actor, row, existing }: {
  actor: Actor; row: Listing; existing?: string;
}) {
  const complete = actor.university && actor.degree && actor.semester;
  return (
    <div className="container-page container-reading page-section section-grid grid items-start lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <aside className="card role-detail-aside space-y-4">
        <CompanyLogo company={row.company} size={56} />
        <div><h2 className="detail-title">{row.title}</h2><p className="text-muted">{row.company.name}</p></div>
        <p className="text-sm">{row.location} · {row.workMode}</p>
        <p className="text-sm">Deadline {displayDate(row.deadline)}</p>
        <Link className="text-sm font-semibold text-leaf hover:underline" href={`/internships/${row.slug}`}>Read internship details →</Link>
      </aside>
      <section className="application-editor card space-y-5 md:p-8">
        <h2 className="detail-title">Your application</h2>
        {existing ? <>
          <p>An application for this internship is already in your history.</p>
          <Link className="btn btn-primary" href={`/dashboard/applications/${existing}`}>View application</Link>
        </> : row.deadline < new Date() ? <p className="form-error">The application deadline has passed.</p>
          : !complete ? <>
            <p>Add your university, degree and semester before applying.</p>
            <Link className="btn btn-primary" href={`/dashboard/profile?internship=${row.slug}`}>Complete your profile</Link>
          </> : <>
            <dl className="application-profile grid gap-3 bg-ivory p-4 text-sm sm:grid-cols-2">
              <div><dt className="text-muted">Name</dt><dd>{actor.name}</dd></div>
              <div><dt className="text-muted">Email</dt><dd className="break-all">{actor.email}</dd></div>
              <div><dt className="text-muted">University</dt><dd>{actor.university}</dd></div>
              <div><dt className="text-muted">Degree</dt><dd>{actor.degree} · Semester {actor.semester}</dd></div>
            </dl>
            <ApplicationForm internshipId={row.id} />
          </>}
      </section>
    </div>
  );
}
