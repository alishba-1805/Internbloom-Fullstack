import "server-only";
import { PrismaClient } from "@prisma/client";

const globalPrisma = globalThis as typeof globalThis & { internBloomPrisma?: PrismaClient };
export const prisma = globalPrisma.internBloomPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalPrisma.internBloomPrisma = prisma;
