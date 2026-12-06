import Link from "next/link";
import InternshipCard from "@/components/InternshipCard";
import FilterBar, { type SearchValues } from "@/components/FilterBar";
import type { searchListings } from "@/lib/internships";

export default function InternshipExplorer({ filters, results, error }: {
  filters: SearchValues; results?: Awaited<ReturnType<typeof searchListings>>; error?: string;
}) {
  function resultsLink(change: { omit?: string; page?: number }) {
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(filters)) {
      if (value && name !== "page" && name !== change.omit) params.set(name, value);
    }
    if (change.page) params.set("page", String(change.page));
    return params.size ? `/internships?${params}` : "/internships";
  }

  const active = [
    ["q", "Search", filters.q],
    ["field", "Field", filters.field],
    ["city", "City", filters.city],
    ["mode", "Arrangement", filters.mode],
    ["paid", "Stipend", filters.paid],
    ["sort", "Sort", filters.sort === "stipend" ? "Highest stipend" : filters.sort === "deadline" ? "Closing soon" : undefined],
  ].filter(([, , value]) => value);

  return (
    <div className="container-page catalog-layout page-section">
      <details className="catalog-filter" open>
        <summary>Search and filters</summary>
        <FilterBar values={filters} />
      </details>
      <section className="catalog-results space-y-6" aria-label="Internship results">
        {error && <p role="alert" className="form-error">{error}</p>}
        {results && <>
          <div className="catalog-results-head">
            {!active.length && <h2 className="text-xl font-bold text-forest md:text-2xl">Recently posted</h2>}
            <p className="text-sm font-medium text-muted">{results.total} {results.total === 1 ? "internship" : "internships"} found</p>
            {active.length > 0 && <ul className="catalog-active" aria-label="Active filters">
              {active.map(([key, label, value]) => <li key={key}>
                <Link href={resultsLink({ omit: key })} aria-label={`Remove ${label?.toLowerCase()}: ${value}`}>
                  {value} <span aria-hidden="true">×</span>
                </Link>
              </li>)}
            </ul>}
          </div>
          {results.items.length ? <div className="catalog-results-grid">
            {results.items.map((row) => <InternshipCard key={row.id} internship={row} />)}
          </div> : <div className="card text-muted">
            <p>No internships match these filters.</p>
            <Link className="mt-3 inline-block font-semibold text-leaf underline" href="/internships">Clear all filters</Link>
          </div>}
          {results.pages > 1 && <nav aria-label="Internship results pages" className="flex flex-wrap items-center gap-3">
            {results.page > 1 && <Link href={resultsLink({ page: Math.min(results.page - 1, results.pages) })} className="btn btn-secondary">Previous</Link>}
            <span className="text-sm text-muted">Page {results.page} of {results.pages}</span>
            {results.page < results.pages && <Link href={resultsLink({ page: results.page + 1 })} className="btn btn-secondary">Next</Link>}
          </nav>}
        </>}
      </section>
    </div>
  );
}
