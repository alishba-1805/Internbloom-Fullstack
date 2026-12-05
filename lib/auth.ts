import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { validId } from "@/lib/validation";
import { dashboardPath } from "@/lib/session-paths";

export const safeUser = {
  id: true, name: true, email: true, role: true, companyId: true,
  university: true, degree: true, semester: true,
} as const;

export const getCurrentUser = cache(async () => {
  const session = await auth();
  if (!validId(session?.user?.id)) return null;
  return prisma.user.findUnique({ where: { id: session.user.id }, select: safeUser });
});

export type Actor = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export async function requireActor(...roles: Role[]) {
  const user = await getCurrentUser();
  if (!user) throw new AppError(401, "Sign in to continue.");
  if (roles.length && !roles.includes(user.role)) throw new AppError(403, "You do not have permission for this operation.");
  return user;
}

export async function requirePage(role: Role, callback = dashboardPath(role)) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?expired=1&callbackUrl=${encodeURIComponent(callback)}`);
  if (user.role !== role) redirect(dashboardPath(user.role));
  return user;
}
