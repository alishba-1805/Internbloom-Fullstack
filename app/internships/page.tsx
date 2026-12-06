import InternshipExplorer from "@/components/InternshipExplorer";
import PageHeader from "@/components/PageHeader";
import { searchListings } from "@/lib/internships";
import { AppError } from "@/lib/errors";

export const metadata = { title: "Browse internships", description: "Search and filter open internships for students in Pakistan." };

export default async function InternshipsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters: Record<string, string | undefined> = {};
  for (const key of ["q", "field", "city", "mode", "paid", "sort", "page"]) {
    const value = params[key];
    if (typeof value === "string") filters[key] = value;
  }
  let results;
  let error;
  try {
    results = await searchListings(params);
  } catch (problem) {
    if (!(problem instanceof AppError) || problem.status !== 400) throw problem;
    error = problem.message;
  }
  return <>
    <PageHeader wide title="Find an internship" description="Explore open roles by skill, city, or work arrangement." />
    <InternshipExplorer filters={filters} results={results} error={error} />
  </>;
}
