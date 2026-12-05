import Link from "next/link";
import { redirect } from "next/navigation";
import { login, googleLogin } from "@/app/actions/session";
import { googleEnabled } from "@/auth";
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
    <section className="container-page auth-layout">
      <div className="auth-intro">
        <p className="section-kicker">Your first step towards more.</p>
        <h1>Welcome back.</h1>
        <p>Pick up where you left off. Your opportunities and application progress are waiting in your workspace.</p>
      </div>
      <div className="card auth-card">
        <h2 className="font-display text-3xl text-forest">Sign in</h2>
        {params.registered === "1" && <p className="form-success my-3" role="status">Account created. Sign in to continue.</p>}
        {params.error && <p className="form-error my-3" role="alert">
          {params.error === "OAuthAccountNotLinked" ? "This email already has an account. Sign in using its original method." : "Sign-in could not be completed. Please try again."}
        </p>}
        <ActionForm action={login} label="Sign in" className="mt-6 space-y-4">
          <input type="hidden" name="callbackUrl" value={callback} />
          <Field name="email" label="Email address" type="email" autoComplete="email" maxLength={254} />
          <Field name="password" label="Password" type="password" autoComplete="current-password" maxLength={72} />
        </ActionForm>
        {googleEnabled && <form action={googleLogin} className="mt-4 border-t border-line pt-4">
          <input type="hidden" name="callbackUrl" value={callback} />
          <button type="submit" className="btn btn-secondary">Continue with Google</button>
        </form>}
        <p className="mt-5 text-sm text-muted">New to InternBloom?{" "}
          <Link className="font-semibold text-leaf underline" href={callback ? `/register?callbackUrl=${encodeURIComponent(callback)}` : "/register"}>Create an account</Link>
        </p>
      </div>
    </section>
  );
}
