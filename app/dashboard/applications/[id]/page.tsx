import { ApplicationDetails } from "@/components/dashboard/ApplicationsPages";

export const metadata = { title: "Application details" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ApplicationDetails area="dashboard" id={(await params).id} />;
}
