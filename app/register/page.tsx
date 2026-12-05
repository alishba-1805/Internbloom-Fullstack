import Link from "next/link";
import { redirect } from "next/navigation";
import RegisterForm from "@/components/auth/RegisterForm";
import { getCurrentUser } from "@/lib/auth";
import { dashboardPath, safeCallback } from "@/lib/session-paths";

export const metadata = { title: "Create an account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(dashboardPath(user.role));
  const callback = safeCallback((await searchParams).callbackUrl) ?? "";
  return (
    <section className="container-page auth-layout">
      <div className="auth-intro">
        <p className="section-kicker">Your first step towards more.</p>
        <h1>Make room for what’s next.</h1>
        <p>Set up your student account to save opportunities, apply with your profile, and track responses in one place.</p>
      </div>
      <div className="card auth-card">
        <h2 className="mb-6 font-display text-3xl text-forest">Create an account</h2>
        <RegisterForm callback={callback} />
        <p className="mt-5 text-sm text-muted">Already registered?{" "}
          <Link className="font-semibold text-leaf underline" href={callback ? `/login?callbackUrl=${encodeURIComponent(callback)}` : "/login"}>Sign in</Link>
        </p>
      </div>
    </section>
  );
}
