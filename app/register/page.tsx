import Link from "next/link";
import { redirect } from "next/navigation";
import AuthLayout from "@/components/auth/AuthLayout";
import RegisterForm from "@/components/auth/RegisterForm";
import GoogleButton from "@/components/auth/GoogleButton";
import { getCurrentUser } from "@/lib/auth";
import { dashboardPath, safeCallback } from "@/lib/session-paths";

export const metadata = { title: "Create an account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(dashboardPath(user.role));
  const callback = safeCallback((await searchParams).callbackUrl) ?? "";
  return (
    <AuthLayout mode="register" title="Create your student account." description="Create a student account to save internships and track your applications.">
      <RegisterForm callback={callback} />
      <GoogleButton callback={callback} />
      <p className="auth-switch text-sm text-muted">Already registered?{" "}
        <Link className="font-semibold text-leaf underline" href={callback ? `/login?callbackUrl=${encodeURIComponent(callback)}` : "/login"}>Sign in</Link>
      </p>
    </AuthLayout>
  );
}
