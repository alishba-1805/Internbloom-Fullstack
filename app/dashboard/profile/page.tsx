import Link from "next/link";
import { saveProfile } from "@/app/actions/mutations";
import { WorkspaceHeading } from "@/components/dashboard/WorkspaceShell";
import ActionForm from "@/components/forms/ActionForm";
import Field from "@/components/forms/Field";
import { requirePage } from "@/lib/auth";

export const metadata = { title: "Student profile" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ internship?: string }> }) {
  const user = await requirePage("USER", "/dashboard/profile");
  const value = (await searchParams).internship;
  const callback = typeof value === "string" && /^[a-z0-9-]{1,120}$/.test(value) ? `/apply?internship=${value}` : undefined;
  return <>
    <WorkspaceHeading title="Student profile" description="These details are copied to the applications you submit." />
    <div className="card max-w-2xl">
      <p className="mb-5 break-all text-sm text-muted">Account email <strong>{user.email}</strong></p>
      <ActionForm action={saveProfile} label="Save profile">
        <Field name="name" label="Full name" initial={user.name} minLength={2} maxLength={100} />
        <Field name="university" label="University" initial={user.university ?? ""} minLength={2} maxLength={120} />
        <Field name="degree" label="Degree" initial={user.degree ?? ""} minLength={2} maxLength={120} />
        <Field name="semester" label="Semester" type="number" initial={user.semester ?? ""} min={1} max={12} />
      </ActionForm>
      {callback && <Link href={callback} className="mt-4 inline-block text-sm font-semibold text-leaf underline">Return to application →</Link>}
    </div>
  </>;
}
