import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import type { ApplicationRecord } from "@/lib/applications";
import { displayDate } from "@/lib/format";

export default function ApplicationTracker({ rows, area, search = false, query = "" }: {
  rows: ApplicationRecord[]; area: "dashboard" | "admin" | "employer"; search?: boolean; query?: string;
}) {
  return (
    <div className="space-y-4">
      {search && <form className="search-inline" action={`/${area}/applications`}>
        <label className="label !mb-0">Applicant or internship
          <input className="input mt-1" name="q" defaultValue={query} maxLength={100} />
        </label>
        <button type="submit" className="btn btn-primary">Search</button>
        {query && <Link href={`/${area}/applications`} className="btn btn-secondary">Reset</Link>}
      </form>}
      {rows.length ? <div className="table-frame" tabIndex={0} role="region" aria-label="Applications">
        <table>
          <thead><tr>
            <th scope="col">Internship</th>
            {area !== "dashboard" && <th scope="col">Applicant</th>}
            <th scope="col">Submitted</th><th scope="col">Status</th><th scope="col">Details</th>
          </tr></thead>
          <tbody>{rows.map((row) => (
            <tr key={row.id}>
              <td><strong>{row.internship.title}</strong><div className="text-xs text-muted">{row.internship.company.name}</div></td>
              {area !== "dashboard" && <td>{row.fullName}</td>}
              <td>{displayDate(row.submittedAt)}</td><td><StatusBadge status={row.status} /></td>
              <td><Link href={`/${area}/applications/${row.id}`} aria-label={`Open ${row.internship.title} application`} className="font-semibold text-leaf underline">Open</Link></td>
            </tr>
          ))}</tbody>
        </table>
      </div> : <div className="card space-y-3">
        <p className="text-muted">{query ? "No matching applications." : "There are no applications here yet."}</p>
        {area === "dashboard" && <Link href="/internships" className="btn btn-secondary">Explore internships</Link>}
      </div>}
    </div>
  );
}
