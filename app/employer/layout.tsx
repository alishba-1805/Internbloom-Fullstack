import type { ReactNode } from "react";
import WorkspaceShell from "@/components/dashboard/WorkspaceShell";
import { requirePage } from "@/lib/auth";

export default async function Layout({ children }: { children: ReactNode }) {
  const user = await requirePage("EMPLOYER");
  return <WorkspaceShell area="employer" name={user.name}>{children}</WorkspaceShell>;
}
