import Link from "next/link";
import { removeBookmark } from "@/app/actions/mutations";
import { WorkspaceHeading } from "@/components/dashboard/WorkspaceShell";
import ActionForm from "@/components/forms/ActionForm";
import CompanyLogo from "@/components/CompanyLogo";
import { savedFor } from "@/lib/applications";
import { requirePage } from "@/lib/auth";

export const metadata = { title: "Saved internships" };

export default async function SavedPage() {
  const user = await requirePage("USER", "/dashboard/saved");
  const records = await savedFor(user);
  const now = new Date();
  return <>
    <WorkspaceHeading title="Saved internships" description="Keep opportunities you want to revisit in one place.">
      <Link href="/internships" className="btn btn-primary">Browse internships</Link>
    </WorkspaceHeading>
    {records.length ? <div className="space-y-4">
      {records.map(({ id, internship }) => <article key={id} className="card flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <CompanyLogo company={internship.company} />
          <div>
            <h2 className="text-lg font-semibold text-forest">
              {internship.publicationStatus === "PUBLISHED" ? <Link className="hover:underline" href={`/internships/${internship.slug}`}>{internship.title}</Link> : internship.title}
            </h2>
            <p className="text-sm text-muted">{internship.company.name} · {internship.location}</p>
            {(internship.publicationStatus !== "PUBLISHED" || internship.deadline < now) && <p className="mt-1 text-sm font-semibold">Applications closed</p>}
          </div>
        </div>
        <ActionForm action={removeBookmark} label="Remove bookmark" secondary><input type="hidden" name="id" value={id} /></ActionForm>
      </article>)}
    </div> : <p className="card text-muted">You haven’t bookmarked an internship yet.</p>}
  </>;
}
