import Link from "next/link";
import { redirect } from "next/navigation";
import AuthLayout from "@/components/auth/AuthLayout";
import RegisterForm from "@/components/auth/RegisterForm";
import GoogleButton from "@/components/auth/GoogleButton";
import { getCurrentUser } from "@/lib/auth";
import { dashboardPath, safeCallback } from "@/lib/session-paths";

export const metadata = { title: "Create an account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string; type?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(dashboardPath(user.role));
  const params = await searchParams;
  const callback = safeCallback(params.callbackUrl) ?? "";
  const query = (type?: string) => {
    const search = new URLSearchParams();
    if (type) search.set("type", type);
    if (callback) search.set("callbackUrl", callback);
    return search.size ? `?${search}` : "";
  };
  const type = params.type === "employer" ? "employer" : params.type === "student" ? "student" : null;
  const signIn = <p className="auth-switch text-sm text-muted">Already registered?{" "}
    <Link className="font-semibold text-leaf underline" href={callback ? `/login?callbackUrl=${encodeURIComponent(callback)}` : "/login"}>Sign in</Link>
  </p>;

  if (!type) return (
    <AuthLayout mode="register" title="Create your account." description="Choose how you will use InternBloom.">
      <ul className="account-choices" aria-label="Account type">
        <li><Link href={`/register${query("student")}`} className="account-choice">
          <strong>I&apos;m a student</strong>
          <span>Find internships, save a shortlist, import your CV and track applications.</span>
        </Link></li>
        <li><Link href={`/register${query("employer")}`} className="account-choice">
          <strong>I&apos;m an employer</strong>
          <span>Set up your company, post internships and review your applicants.</span>
        </Link></li>
      </ul>
      <p className="auth-note">Students can also sign up with Google. Employer accounts use email and password.</p>
      {signIn}
    </AuthLayout>
  );

  return type === "student" ? (
    <AuthLayout mode="register" title="Create your student account." description="Save internships and track your applications.">
      <RegisterForm callback={callback} type="student" />
      <GoogleButton callback={callback} />
      <p className="auth-note"><Link className="underline" href={`/register${query()}`}>Not a student? Change account type</Link></p>
      {signIn}
    </AuthLayout>
  ) : (
    <AuthLayout mode="register" wide title="Register your company." description="Create an employer account and your company profile together. Listings are reviewed before they appear publicly.">
      <RegisterForm callback={callback} type="employer" />
      <p className="auth-note">Employers register with email and password. Google sign-up is for students only.{" "}
        <Link className="underline" href={`/register${query()}`}>Change account type</Link></p>
      {signIn}
    </AuthLayout>
  );
}
