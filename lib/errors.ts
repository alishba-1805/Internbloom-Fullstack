import "server-only";
import { Prisma } from "@prisma/client";

export class AppError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function publicError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return new AppError(409, "This record already exists.");
    if (error.code === "P2025") return new AppError(404, "Record not found.");
    if (["P2014", "P2034"].includes(error.code)) {
      return new AppError(409, "The record changed or is still in use. Refresh and try again.");
    }
  }
  console.error("InternBloom operation failed", error instanceof Error ? error.name : "Unknown");
  return new AppError(500, "We couldn't complete that request. Please try again.");
}
