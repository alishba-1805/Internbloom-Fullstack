import { InternshipEditor } from "@/components/dashboard/InternshipManagement";

export const metadata = { title: "Create an internship" };

export default function Page() {
  return <InternshipEditor area="employer" />;
}
