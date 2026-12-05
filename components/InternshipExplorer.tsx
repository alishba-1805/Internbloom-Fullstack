import Link from "next/link";
import InternshipCard from "@/components/InternshipCard";
import FilterBar, { type SearchValues } from "@/components/FilterBar";
import type { searchListings } from "@/lib/internships";

export default function InternshipExplorer({ filters, results, error }: {
  filters: SearchValues; results?: Awaited<ReturnType<typeof searchListings>>; error?: string;
}) {
  function pageLink(page: number) {
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(filters)) if (value) params.set(name, value);
    params.set("page", String(page));
    return `/internships?${params}`;
  }
  return (
    <div className="container-page space-y-6 pt-7">
      <FilterBar values={filters} />
      {error && <p role="alert" className="form-error">{error}</p>}
      {results && <>
        <p className="font-semibold text-forest">{results.total} {results.total === 1 ? "internship" : "internships"} found</p>
        {results.items.length ? <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {results.items.map((row) => <InternshipCard key={row.id} internship={row} />)}
        </div> : <div className="card text-muted">No internships match this view. Change your filters or return to the first page.</div>}
        {results.pages > 1 && <nav aria-label="Internship results pages" className="flex flex-wrap items-center gap-3">
          {results.page > 1 && <Link href={pageLink(Math.min(results.page - 1, results.pages))} className="btn btn-secondary">Previous</Link>}
          <span className="text-sm text-muted">Page {results.page} of {results.pages}</span>
          {results.page < results.pages && <Link href={pageLink(results.page + 1)} className="btn btn-secondary">Next</Link>}
        </nav>}
      </>}
    </div>
  );
}
