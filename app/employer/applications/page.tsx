import { ApplicationsList } from "@/components/dashboard/ApplicationsPages";

export const metadata = { title: "Applicants" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  return <ApplicationsList area="employer" query={(await searchParams).q} />;
}
