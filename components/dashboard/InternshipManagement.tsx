import Link from "next/link";
import { notFound } from "next/navigation";
import { addInternship, editInternship, removeInternship } from "@/app/actions/mutations";
import { WorkspaceHeading } from "@/components/dashboard/WorkspaceShell";
import StatusBadge, { statusLabel } from "@/components/StatusBadge";
import ActionForm from "@/components/forms/ActionForm";
import Field from "@/components/forms/Field";
import { cities, internshipFields, workModes } from "@/data/catalog-options";
import { requirePage } from "@/lib/auth";
import { managedListing, managementScope, publicationChoices } from "@/lib/internships";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { displayDate, formatStipend } from "@/lib/format";

type Area = "admin" | "employer";
const roleFor = { admin: "ADMIN", employer: "EMPLOYER" } as const;
const options = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

export async function InternshipManagement({ area, query, notice }: { area: Area; query?: string; notice?: string }) {
  const user = await requirePage(roleFor[area], `/${area}/internships`);
  if (area === "employer" && !user.companyId) return <CompanyAssignment />;
  const q = typeof query === "string" ? query.trim().slice(0, 100) : "";
  const match = { contains: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), mode: "insensitive" } as const;
  const rows = await prisma.internship.findMany({
    where: {
      ...managementScope(user),
      ...(q ? { OR: [{ title: match }, { company: { name: match } }] } : {}),
    },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    select: { id: true, title: true, publicationStatus: true, deadline: true, stipend: true, company: { select: { name: true } } },
  });
  return <>
    <WorkspaceHeading title="Internship listings" description={area === "admin" ? "Manage and moderate opportunities across all companies." : "Manage your company’s listings and submit drafts for moderation."}>
      <Link href={`/${area}/internships/new`} className="btn btn-primary">Create internship</Link>
    </WorkspaceHeading>
    {notice === "deleted" && <p role="status" className="form-success mb-4">Internship deleted.</p>}
    <form className="search-inline" action={`/${area}/internships`}>
      <label className="label !mb-0">Title or company<input name="q" className="input mt-1" defaultValue={q} maxLength={100} /></label>
      <button className="btn btn-primary" type="submit">Search</button>
      {q && <Link href={`/${area}/internships`} className="btn btn-secondary">Reset</Link>}
    </form>
    {rows.length ? <div className="table-frame mt-5" role="region" tabIndex={0} aria-label="Internship listings">
      <table>
        <thead><tr><th scope="col">Internship</th><th scope="col">Status</th><th scope="col">Deadline</th><th scope="col">Stipend</th><th scope="col">Manage</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.id}>
          <td><strong>{row.title}</strong><div className="text-xs text-muted">{row.company.name}</div></td>
          <td><StatusBadge status={row.publicationStatus} /></td><td>{displayDate(row.deadline)}</td><td>{formatStipend(row.stipend)}</td>
          <td><Link className="font-semibold text-leaf underline" aria-label={`Manage ${row.title}`} href={`/${area}/internships/${row.id}/edit`}>Manage</Link></td>
        </tr>)}</tbody>
      </table>
    </div> : <p className="card mt-5 text-muted">{q ? "No listings match your search." : "There are no internship listings here yet."}</p>}
  </>;
}

function CompanyAssignment() {
  return <p className="card">Ask an administrator to assign your company before managing listings.</p>;
}

export async function InternshipEditor({ area, id }: { area: Area; id?: string }) {
  const callback = id ? `/${area}/internships/${id}/edit` : `/${area}/internships/new`;
  const actor = await requirePage(roleFor[area], callback);
  if (area === "employer" && !actor.companyId) return <CompanyAssignment />;
  let row;
  try {
    if (id) row = await managedListing(actor, id);
  } catch (error) {
    if (error instanceof AppError && [400, 404].includes(error.status)) notFound();
    throw error;
  }
  const companies = area === "admin" && !row ? await prisma.company.findMany({
    select: { id: true, name: true }, orderBy: { name: "asc" },
  }) : [];
  const mayEdit = !row || actor.role === "ADMIN" || row.publicationStatus === "DRAFT";
  const statuses = row ? publicationChoices(actor.role, row.publicationStatus) : [];
  return <>
    <Link href={`/${area}/internships`} className="text-sm font-semibold text-leaf hover:underline">← Internship listings</Link>
    <WorkspaceHeading title={row?.title ?? "Create an internship"}
      description={row?.company.name ?? "Draft a role that gives students a clear picture of the work."}>
      {row && <StatusBadge status={row.publicationStatus} />}
    </WorkspaceHeading>
    {!row && area === "admin" && !companies.length ? <p className="card">Add a company before creating an internship.</p> :
      <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
        <section className="card">
          <h2 className="detail-title">Listing details</h2>
          {mayEdit ? <ActionForm action={row ? editInternship : addInternship} label={row ? "Save listing" : "Create draft"}>
            {row && <input type="hidden" name="id" value={row.id} />}
            {!row && area === "admin" && <Field name="companyId" label="Company"
              choices={companies.map((company) => ({ value: company.id, label: company.name }))} />}
            <Field name="title" label="Internship title" initial={row?.title} minLength={3} maxLength={100} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field name="field" label="Field" initial={row?.field} choices={options(internshipFields)} />
              <Field name="location" label="City" initial={row?.location} choices={options(cities)} />
              <Field name="workMode" label="Work arrangement" initial={row?.workMode} choices={options(workModes)} />
              <Field name="duration" label="Duration" initial={row?.duration} maxLength={50} placeholder="10 weeks" />
              <Field name="stipend" label="Monthly stipend (PKR)" type="number" min={0} max={1000000} initial={row?.stipend}
                hint="Enter 0 for an unpaid internship." />
              <Field name="deadline" label="Closing date" type="date" initial={row?.deadline.toISOString().slice(0, 10)} />
            </div>
            <Field name="description" label="Role description" type="textarea" initial={row?.description} minLength={20} maxLength={4000} />
            <Field name="responsibilities" label="Responsibilities" type="textarea" initial={row?.responsibilities.join("\n")} hint="One item per line. Up to 15 items." />
            <Field name="requirements" label="Requirements" type="textarea" initial={row?.requirements.join("\n")} hint="One item per line. Up to 15 items." />
            <Field name="skills" label="Skills" initial={row?.skills.map(({ skill }) => skill.name).join(", ")} hint="Separate up to 15 skills with commas." />
          </ActionForm> : <>
            <p className="mb-3 leading-7">{row?.description}</p>
            <p className="text-sm text-muted">Move the listing to draft before changing its content. A published internship must be closed first.</p>
          </>}
        </section>
        {row && <aside className="space-y-5">
          <div className="card space-y-4">
            <h2 className="detail-title">Publication</h2>
            <StatusBadge status={row.publicationStatus} />
            <p className="text-sm leading-6 text-muted">Employer drafts are reviewed before going live. Closing a listing stops new applications and saves.</p>
            {statuses.length > 0 && <ActionForm key={row.publicationStatus} action={editInternship} label="Change publication status">
              <input type="hidden" name="id" value={row.id} />
              <Field name="publicationStatus" label="Next status" choices={statuses.map((status) => ({ value: status, label: statusLabel(status) }))} />
            </ActionForm>}
          </div>
          {["CLOSED", "DRAFT"].includes(row.publicationStatus) && <div className="card space-y-4">
            <h2 className="detail-title">Remove listing</h2>
            <p className="text-sm text-muted">Listings with applications or bookmarks are kept for their history.</p>
            <ActionForm action={removeInternship} confirm="Permanently delete this internship?" label="Delete internship" secondary>
              <input type="hidden" name="id" value={row.id} />
            </ActionForm>
          </div>}
        </aside>}
      </div>}
  </>;
}
