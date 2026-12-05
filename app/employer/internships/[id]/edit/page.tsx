import { InternshipEditor } from "@/components/dashboard/InternshipManagement";

export const metadata = { title: "Edit internship" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <InternshipEditor area="employer" id={(await params).id} />;
}
