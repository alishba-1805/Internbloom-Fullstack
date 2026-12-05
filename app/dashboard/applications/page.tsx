import { ApplicationsList } from "@/components/dashboard/ApplicationsPages";

export const metadata = { title: "Applications" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  return <ApplicationsList area="dashboard" query={(await searchParams).q} />;
}
