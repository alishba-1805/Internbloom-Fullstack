"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import Field from "@/components/forms/Field";

export default function RegisterForm({ callback }: { callback: string }) {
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
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const result: { error?: string } = await response.json();
      if (!response.ok) {
        setError(result.error ?? "Registration failed. Try again.");
        return;
      }
      const params = new URLSearchParams({ registered: "1" });
      if (callback) params.set("callbackUrl", callback);
      router.push(`/login?${params}`);
    } catch {
      setError("Could not reach InternBloom. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2.5">
      <fieldset disabled={pending} className="space-y-2.5">
        <Field name="name" label="Full name" autoComplete="name" minLength={2} maxLength={100} />
        <Field name="email" label="Email address" type="email" autoComplete="email" maxLength={254} />
        <Field name="password" label="Password" type="password" autoComplete="new-password" minLength={12} maxLength={72}
          hint="Use at least 12 characters. The server allows up to 72 UTF-8 bytes." />
        <Field name="confirmPassword" label="Confirm password" type="password" autoComplete="new-password" maxLength={72} />
        {mismatch && <p role="alert" className="form-error">The passwords do not match.</p>}
        {error && <p role="alert" className="form-error">{error}</p>}
        <button type="submit" className="btn btn-primary w-full">{pending ? "Creating account…" : "Create student account"}</button>
      </fieldset>
    </form>
  );
}
