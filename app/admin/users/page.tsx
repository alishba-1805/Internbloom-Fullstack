import Link from "next/link";
import { setEmployer } from "@/app/actions/mutations";
import { WorkspaceHeading } from "@/components/dashboard/WorkspaceShell";
import ActionForm from "@/components/forms/ActionForm";
import Field from "@/components/forms/Field";
import { requirePage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Users and employer assignments" };

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requirePage("ADMIN", "/admin/users");
  const value = (await searchParams).q;
  const q = typeof value === "string" ? value.trim().slice(0, 100) : "";
  const contains = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = { contains, mode: "insensitive" } as const;
  const [users, companies] = await Promise.all([
    prisma.user.findMany({
      where: q ? { OR: [{ name: match }, { email: match }] } : {},
      select: { id: true, name: true, email: true, role: true, company: { select: { name: true } } }, orderBy: { name: "asc" },
    }),
    prisma.company.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  return <>
    <WorkspaceHeading title="Users" description="Review accounts and assign approved employers to a company." />
    <form action="/admin/users" className="search-inline">
      <label className="label !mb-0">Name or email<input name="q" className="input mt-1" defaultValue={q} maxLength={100} /></label>
      <button className="btn btn-primary" type="submit">Search</button>
      {q && <Link href="/admin/users" className="btn btn-secondary">Reset</Link>}
    </form>
    {users.length ? <div className="table-frame my-5" role="region" aria-label="Users" tabIndex={0}>
      <table>
        <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Company</th></tr></thead>
        <tbody>{users.map((user) => <tr key={user.id}><td>{user.name}</td><td>{user.email}</td><td>{user.role}</td><td>{user.company?.name ?? "—"}</td></tr>)}</tbody>
      </table>
    </div> : <p className="card my-5 text-muted">No accounts match your search.</p>}
    <section className="card max-w-2xl">
      <h2 className="detail-title">Assign an employer</h2>
      <p className="mb-4 text-sm text-muted">The account gains access to hiring records for the company you select.</p>
      {companies.length && users.some((user) => user.role !== "ADMIN") ? <ActionForm action={setEmployer} label="Assign employer"
        confirm="Assign this account employer access for the selected company?">
        <Field name="userId" label="Account" choices={users.filter((user) => user.role !== "ADMIN").map((user) => ({ value: user.id, label: `${user.name} (${user.email})` }))} />
        <Field name="companyId" label="Company" choices={companies.map((company) => ({ value: company.id, label: company.name }))} />
      </ActionForm> : <p className="text-sm text-muted">An eligible account and a company are required.</p>}
    </section>
  </>;
}
