import type { ReactNode } from "react";
import WorkspaceShell from "@/components/dashboard/WorkspaceShell";
import { requirePage } from "@/lib/auth";

export default async function Layout({ children }: { children: ReactNode }) {
  const user = await requirePage("USER");
  return <WorkspaceShell area="dashboard" name={user.name}>{children}</WorkspaceShell>;
}
