import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { canOpen, dashboardPath, safeCallback } from "@/lib/session-paths";

export default async function Workspace({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const actor = await getCurrentUser();
  if (!actor) redirect("/login?expired=1");
  const callback = safeCallback((await searchParams).callbackUrl);
  redirect(callback && canOpen(actor.role, callback) ? callback : dashboardPath(actor.role));
}
