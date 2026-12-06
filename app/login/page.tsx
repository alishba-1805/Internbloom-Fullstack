import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/app/actions/session";
import GoogleButton from "@/components/auth/GoogleButton";
import AuthLayout from "@/components/auth/AuthLayout";
import ActionForm from "@/components/forms/ActionForm";
import Field from "@/components/forms/Field";
import { getCurrentUser } from "@/lib/auth";
import { dashboardPath, safeCallback } from "@/lib/session-paths";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{
  callbackUrl?: string; registered?: string; error?: string;
}> }) {
  const user = await getCurrentUser();
  if (user) redirect(dashboardPath(user.role));
  const params = await searchParams;
  const callback = safeCallback(params.callbackUrl) ?? "";
  return (
    <AuthLayout mode="login" title="Welcome back." description="Sign in to see your saved internships and application progress.">
      {params.registered === "1" && <p className="form-success my-3" role="status">Account created. Sign in to continue.</p>}
      {params.registered === "employer" && <p className="form-success my-3" role="status">Employer account and company created. Sign in to open your workspace.</p>}
      {params.error && <p className="form-error my-3" role="alert">
        {params.error === "OAuthAccountNotLinked" ? "This email already has an account. Sign in using its original method." : "Sign-in could not be completed. Please try again."}
      </p>}
      <ActionForm action={login} label="Sign in" className="space-y-4 [&_button[type=submit]]:w-full">
        <input type="hidden" name="callbackUrl" value={callback} />
        <Field name="email" label="Email address" type="email" autoComplete="email" maxLength={254} />
        <Field name="password" label="Password" type="password" autoComplete="current-password" maxLength={72} />
      </ActionForm>
      <GoogleButton callback={callback} />
      <p className="auth-switch text-sm text-muted">New to InternBloom?{" "}
        <Link className="font-semibold text-leaf underline" href={callback ? `/register?callbackUrl=${encodeURIComponent(callback)}` : "/register"}>Create an account</Link>
        {" "}or{" "}
        <Link className="font-semibold text-leaf underline" href="/register?type=employer&callbackUrl=%2Femployer">register as an employer</Link>.
      </p>
    </AuthLayout>
  );
}
