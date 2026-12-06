import Link from "next/link";
import CareerCube from "@/components/CareerCube";
import type { ReactNode } from "react";
import { logout } from "@/app/actions/session";
import WorkspaceNav from "@/components/dashboard/WorkspaceNav";

const links = {
  dashboard: [["Overview", ""], ["Applications", "/applications"], ["Saved internships", "/saved"], ["Student profile", "/profile"]],
  employer: [["Overview", ""], ["Company profile", "/company"], ["Internship listings", "/internships"], ["Applicants", "/applications"]],
  admin: [["Overview", ""], ["Internship listings", "/internships"], ["Companies", "/companies"], ["Users", "/users"], ["Applications", "/applications"]],
};

export type Area = keyof typeof links;

export default function WorkspaceShell({ area, name, children }: { area: Area; name: string; children: ReactNode }) {
  const title = area === "dashboard" ? "Student workspace" : area === "employer" ? "Employer workspace" : "Administration";
  return (
    <div className="workspace container-page" data-area={area}>
      <aside className="workspace-sidebar">
        <p className="workspace-title">{title}</p>
        <p className="mb-4 text-sm opacity-80 [overflow-wrap:anywhere]">{name}</p>
        <WorkspaceNav links={links[area].map(([label, path]) => ({ label, href: `/${area}${path}` }))} />
        <form action={logout} className="mt-4 border-t border-white/20 pt-3">
          <button className="workspace-nav-link" type="submit">Sign out</button>
        </form>
      </aside>
      <div className="workspace-content">
        <div className="geometry-layer"><CareerCube ambient /></div>
        <nav className="mb-3 text-sm text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:underline">Home</Link><span aria-hidden="true"> / </span>
          <Link href={`/${area}`} className="hover:underline">{title}</Link>
        </nav>
        {children}
      </div>
    </div>
  );
}

export function WorkspaceHeading({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return <header className="workspace-heading">
    <div><h1>{title}</h1>{description && <p className="mt-2 leading-7 text-muted">{description}</p>}</div>
    {children}
  </header>;
}

export function Stats({ items }: { items: [string, number][] }) {
  return <dl className="workspace-stats">
    {items.map(([label, value]) => <div key={label} className="card"><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>;
}
