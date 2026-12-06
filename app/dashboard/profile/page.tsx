import Link from "next/link";
import ProfileEditor from "@/components/dashboard/ProfileEditor";
import { WorkspaceHeading } from "@/components/dashboard/WorkspaceShell";
import { requirePage } from "@/lib/auth";

export const metadata = { title: "Student profile" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ internship?: string }> }) {
  const user = await requirePage("USER", "/dashboard/profile");
  const value = (await searchParams).internship;
  const callback = typeof value === "string" && /^[a-z0-9-]{1,120}$/.test(value) ? `/apply?internship=${value}` : undefined;
  return <>
    <WorkspaceHeading title="Student profile" description="These details are copied to the applications you submit." />
    <p className="mb-5 break-all text-sm text-muted">Account email <strong>{user.email}</strong></p>
    <ProfileEditor initial={{ name: user.name, university: user.university ?? "", degree: user.degree ?? "", semester: String(user.semester ?? "") }} />
    {callback && <Link href={callback} className="mt-4 inline-block text-sm font-semibold text-leaf underline">Return to application →</Link>}
  </>;
}
