import PageHeader from "@/components/PageHeader";

export const metadata = { title: "Cookie Policy" };

export default function CookiesPage() {
  return <>
    <PageHeader width="reading" title="Cookie Policy" description="How InternBloom uses cookies for sign-in and session security." />
    <div className="container-page page-reading legal-copy">
      <h2>Sign-in and session cookies</h2>
      <p>Auth.js uses cookies to keep you signed in, protect authentication requests and return you to an allowed page. These cookies are required for protected workspaces. A session has an eight-hour configured lifetime and sign-out clears the active session.</p>
      <h2>Google sign-in</h2>
      <p>If you choose Google, its sign-in page may use Google’s own cookies. InternBloom uses short-lived cookies to check the OAuth handoff. The portal does not add advertising or analytics cookies.</p>
      <p>You can clear the site’s cookies in your browser. You will need to sign in again to open your workspace.</p>
    </div>
  </>;
}
