import Link from "next/link";
import PageHeader from "@/components/PageHeader";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return <>
    <PageHeader width="reading" title="Privacy Policy" description="How the academic demonstration handles account, application and CV information." />
    <div className="container-page page-reading legal-copy">
      <h2>Account and application data</h2>
      <p>MongoDB Atlas stores your account, profile and bookmarks. Password-based accounts store a password hash. When you apply, the submitted profile snapshot and application are visible to you, the assigned employer and administrators who handle the demonstration.</p>
      <h2>CV import</h2>
      <p>CV files are processed temporarily by the application. The import returns only clearly identified profile suggestions for your review. It does not retain the original file or send CV content to an AI service. Only profile fields you save are added to your account. Import does not change your sign-in email, password or role.</p>
      <h2>Service providers and retention</h2>
      <p>Vercel hosts the site. Google processes sign-in when you choose its button, and the portal saves the linked provider identity. Cloudinary stores company logos. Profile and application data are kept while needed for the academic demonstration. There is no automated deletion schedule. Contact <Link href="/contact">the project team</Link> to request removal.</p>
      <p>Use synthetic CVs and application information for demonstrations.</p>
    </div>
  </>;
}
