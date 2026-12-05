import { requireActor, safeUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { respond } from "@/lib/http";

export function GET() {
  return respond(async () => {
    await requireActor("ADMIN");
    return prisma.user.findMany({ select: safeUser, orderBy: { name: "asc" } });
  });
}
