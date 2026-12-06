import Link from "next/link";
import PageHeader from "@/components/PageHeader";

export const metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return <>
    <PageHeader width="reading" title="Terms of Service" description="Conditions for using the InternBloom academic demonstration." />
    <div className="container-page page-reading legal-copy">
      <h2>What the portal is for</h2>
      <p>InternBloom demonstrates internship discovery, applications and employer review. The organisations and vacancies in the seeded catalogue are fictional. An application, interview status or acceptance in the portal does not represent an actual offer of work.</p>
      <h2>Responsible use</h2>
      <p>Use synthetic details for demonstrations. Upload only a document you are allowed to use. Keep your password private and access only your own account or records assigned to your role.</p>
      <h2>Project availability</h2>
      <p>The student team may pause or retire the demonstration after assessment. Contact <Link href="/contact">the project team</Link> about access or content concerns.</p>
    </div>
  </>;
}
