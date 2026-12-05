import Link from "next/link";
import { notFound } from "next/navigation";
import { reviewApplication, withdrawApplication } from "@/app/actions/mutations";
import ApplicationTracker from "@/components/ApplicationTracker";
import StatusBadge, { statusLabel } from "@/components/StatusBadge";
import { WorkspaceHeading, type Area } from "@/components/dashboard/WorkspaceShell";
import ActionForm from "@/components/forms/ActionForm";
import Field from "@/components/forms/Field";
import { requirePage } from "@/lib/auth";
import { applicationChoices, applicationDetail, applicationsFor } from "@/lib/applications";
import { AppError } from "@/lib/errors";
import { displayDate } from "@/lib/format";

const roles = { dashboard: "USER", employer: "EMPLOYER", admin: "ADMIN" } as const;

export async function ApplicationsList({ area, query }: { area: Area; query?: string }) {
  const user = await requirePage(roles[area], `/${area}/applications`);
  if (user.role === "EMPLOYER" && !user.companyId) return <p className="card">Ask an administrator to assign your company.</p>;
  const q = typeof query === "string" ? query.trim().slice(0, 100) : "";
  const literal = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rows = await applicationsFor(user, literal);
  return <>
    <WorkspaceHeading title={area === "employer" ? "Applicants" : "Applications"}
      description={area === "dashboard" ? "Review your application history and current decisions." : "Review submitted applications and manage their progress."} />
    <ApplicationTracker rows={rows} area={area} search={area !== "dashboard"} query={q} />
  </>;
}

export async function ApplicationDetails({ area, id }: { area: Area; id: string }) {
  const actor = await requirePage(roles[area], `/${area}/applications/${id}`);
  let row;
  try {
    row = await applicationDetail(actor, id);
  } catch (error) {
    if (error instanceof AppError && [400, 403, 404].includes(error.status)) notFound();
    throw error;
  }
  const choices = applicationChoices(actor.role, row.status);
  return <>
    <Link href={`/${area}/applications`} className="text-sm font-semibold text-leaf hover:underline">← Applications</Link>
    <WorkspaceHeading title={row.internship.title} description={row.internship.company.name}>
      <StatusBadge status={row.status} />
    </WorkspaceHeading>
    <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
      <section className="card space-y-4">
        <h2 className="detail-title">{area === "dashboard" ? "Submitted details" : "Applicant details"}</h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          {[["Name", row.fullName], ["Email", row.email], ["University", row.university], ["Degree", row.degree], ["Semester", row.semester]].map(([label, value]) =>
            <div key={label}><dt className="text-sm text-muted">{label}</dt><dd className="[overflow-wrap:anywhere]">{value}</dd></div>)}
        </dl>
        <div className="border-t border-line pt-4">
          <h3 className="font-semibold text-forest">Motivation</h3>
          <p className="mt-2 whitespace-pre-wrap leading-7 [overflow-wrap:anywhere]">{row.motivation}</p>
        </div>
      </section>
      <aside className="card space-y-4">
        <h2 className="detail-title">Application timeline</h2>
        <ol className="timeline">
          {row.history.map((event, index) => <li key={index}>
            <strong>{statusLabel(event.status)}</strong><time dateTime={event.at.toISOString()}>{displayDate(event.at)}</time>
          </li>)}
        </ol>
        {choices.length > 0 && (actor.role === "USER" ?
          <ActionForm action={withdrawApplication} label="Withdraw application" secondary
            confirm="Withdraw this application? The hiring team will see that you withdrew, and you cannot apply again for this listing.">
            <input type="hidden" name="id" value={row.id} />
          </ActionForm> :
          <ActionForm action={reviewApplication} label="Update status" key={row.status}>
            <input type="hidden" name="id" value={row.id} />
            <Field name="status" label="Next status" choices={choices.map((status) => ({ value: status, label: statusLabel(status) }))} />
          </ActionForm>)}
      </aside>
    </div>
  </>;
}
