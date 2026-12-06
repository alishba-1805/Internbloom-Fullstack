"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import Field from "@/components/forms/Field";
import { cities } from "@/data/catalog-options";

export default function RegisterForm({ callback, type = "student" }: { callback: string; type?: "student" | "employer" }) {
  const employer = type === "employer";
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [mismatch, setMismatch] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const payload = Object.fromEntries(new FormData(event.currentTarget));
    const passwordsDiffer = payload.password !== payload.confirmPassword;
    setMismatch(passwordsDiffer);
    setError("");
    if (passwordsDiffer) return;
    setPending(true);
    try {
      const response = await fetch("/api/register", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload, accountType: type }),
      });
      const result: { error?: string } = await response.json();
      if (!response.ok) {
        setError(result.error ?? "Registration failed. Try again.");
        return;
      }
      const params = new URLSearchParams({ registered: employer ? "employer" : "1" });
      const next = callback || (employer ? "/employer" : "");
      if (next) params.set("callbackUrl", next);
      router.push(`/login?${params}`);
    } catch {
      setError("Could not reach InternBloom. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2.5">
      <fieldset disabled={pending} className={employer ? "auth-grid" : "space-y-2.5"}>
        {employer && <legend className="auth-legend">Your account</legend>}
        <Field name="name" label="Full name" autoComplete="name" minLength={2} maxLength={100} />
        <Field name="email" label="Email address" type="email" autoComplete="email" maxLength={254} />
        <Field name="password" label="Password" type="password" autoComplete="new-password" minLength={12} maxLength={72}
          hint="At least 12 characters (72 UTF-8 bytes at most)." />
        <Field name="confirmPassword" label="Confirm password" type="password" autoComplete="new-password" maxLength={72} />
        {employer && <>
          <p className="auth-legend auth-wide" role="presentation">Your company</p>
          <div className="auth-wide"><Field name="companyName" label="Company name" minLength={2} maxLength={100} /></div>
          <Field name="industry" label="Industry" minLength={2} maxLength={100} />
          <Field name="location" label="City" choices={cities.map((city) => ({ label: city, value: city }))} />
          <Field name="description" label="Company description" type="textarea" minLength={20} maxLength={2000} />
          <Field name="culture" label="Working environment" type="textarea" minLength={20} maxLength={2000} />
        </>}
        {mismatch && <p role="alert" className="form-error auth-wide">The passwords do not match.</p>}
        {error && <p role="alert" className="form-error auth-wide">{error}</p>}
        <button type="submit" className="btn btn-primary w-full auth-wide">
          {pending ? "Creating account…" : employer ? "Create employer account" : "Create student account"}
        </button>
      </fieldset>
    </form>
  );
}
