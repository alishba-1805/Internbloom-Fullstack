import { InternshipManagement } from "@/components/dashboard/InternshipManagement";

export const metadata = { title: "Manage internships" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; notice?: string }> }) {
  const params = await searchParams;
  return <InternshipManagement area="employer" query={params.q} notice={params.notice} />;
}
