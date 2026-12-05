import "server-only";
import { Prisma, type ApplicationStatus } from "@prisma/client";
import type { Actor } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { listingFields, openListings } from "@/lib/internships";
import { prisma } from "@/lib/prisma";
import { objectId, option, text, type Input } from "@/lib/validation";

export const applicationFields = {
  id: true, userId: true, internshipId: true, fullName: true, email: true,
  university: true, degree: true, semester: true, motivation: true,
  status: true, history: true, submittedAt: true, updatedAt: true,
  internship: { select: { id: true, title: true, slug: true, company: { select: { name: true } } } },
} as const;
export type ApplicationRecord = Prisma.ApplicationGetPayload<{ select: typeof applicationFields }>;

export function applicationScope(actor: Actor): Prisma.ApplicationWhereInput {
  if (actor.role === "ADMIN") return {};
  if (actor.role === "USER") return { userId: actor.id };
  if (!actor.companyId) throw new AppError(403, "An assigned company is required.");
  return { internship: { companyId: actor.companyId } };
}

export async function applicationsFor(actor: Actor, query = "") {
  return prisma.application.findMany({
    where: {
      ...applicationScope(actor),
      ...(query ? { OR: [
        { fullName: { contains: query, mode: "insensitive" } },
        { internship: { title: { contains: query, mode: "insensitive" } } },
      ] } : {}),
    },
    select: applicationFields, orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
  });
}

export async function applicationDetail(actor: Actor, id: string) {
  const row = await prisma.application.findFirst({
    where: { id: objectId(id), ...applicationScope(actor) }, select: applicationFields,
  });
  if (!row) throw new AppError(404, "Application not found.");
  return row;
}

export async function applyFor(actor: Actor, input: Input) {
  if (actor.role !== "USER") throw new AppError(403, "Only students can apply.");
  const internshipId = objectId(input.internshipId);
  const motivation = text(input.motivation, "Motivation", 30, 2000);
  if (input.confirmed !== true && input.confirmed !== "on") throw new AppError(400, "Confirm your application details.");
  const { university, degree, semester } = actor;
  if (!university || !degree || !semester) throw new AppError(409, "Complete your student profile before applying.");
  const duplicate = () => prisma.application.findUnique({
    where: { userId_internshipId: { userId: actor.id, internshipId } }, select: { id: true },
  });
  if (await duplicate()) throw new AppError(409, "You already applied for this internship.");
  try {
    return await prisma.$transaction(async (tx) => {
      const now = new Date();
      const changed = await tx.internship.updateMany({
        where: { id: internshipId, ...openListings(now) }, data: { revision: { increment: 1 } },
      });
      if (!changed.count) throw new AppError(409, "This internship is no longer accepting applications.");
      return tx.application.create({
        data: {
          userId: actor.id, internshipId, fullName: actor.name, email: actor.email,
          university, degree, semester, motivation, submittedAt: now,
          history: [{ status: "SUBMITTED", at: now }],
        },
        select: applicationFields,
      });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === "P2002" || (error.code === "P2034" && await duplicate()))) {
      throw new AppError(409, "You already applied for this internship.");
    }
    throw error;
  }
}

const statuses = ["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED", "ACCEPTED", "REJECTED", "WITHDRAWN"] as const;
const review: Record<ApplicationStatus, ApplicationStatus[]> = {
  SUBMITTED: ["UNDER_REVIEW", "REJECTED"],
  UNDER_REVIEW: ["SHORTLISTED", "ACCEPTED", "REJECTED"],
  SHORTLISTED: ["ACCEPTED", "REJECTED"],
  ACCEPTED: [], REJECTED: [], WITHDRAWN: [],
};

export function applicationChoices(role: Actor["role"], status: ApplicationStatus): ApplicationStatus[] {
  if (role !== "USER") return review[status];
  return ["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED"].includes(status) ? ["WITHDRAWN"] : [];
}

export async function changeApplication(actor: Actor, id: string, input: Input) {
  const row = await applicationDetail(actor, id);
  const status = option(input.status, "application status", statuses);
  if (actor.role === "USER" && status !== "WITHDRAWN") throw new AppError(403, "Students can only withdraw applications.");
  if (!applicationChoices(actor.role, row.status).includes(status)) {
    throw new AppError(409, "That status change is unavailable.");
  }
  const result = await prisma.application.updateMany({
    where: { id: row.id, status: row.status, ...applicationScope(actor) },
    data: { status, history: { push: { status, at: new Date() } } },
  });
  if (!result.count) throw new AppError(409, "The application changed. Refresh and try again.");
  return applicationDetail(actor, row.id);
}

export async function savedFor(actor: Actor) {
  if (actor.role !== "USER") throw new AppError(403, "Only students can save internships.");
  return prisma.savedInternship.findMany({
    where: { userId: actor.id }, orderBy: { createdAt: "desc" },
    select: { id: true, createdAt: true, internship: { select: listingFields } },
  });
}

export async function saveInternship(actor: Actor, value: unknown) {
  if (actor.role !== "USER") throw new AppError(403, "Only students can save internships.");
  const internshipId = objectId(value);
  return prisma.$transaction(async (tx) => {
    const changed = await tx.internship.updateMany({
      where: { id: internshipId, ...openListings() }, data: { revision: { increment: 1 } },
    });
    if (!changed.count) throw new AppError(404, "Available internship not found.");
    return tx.savedInternship.create({ data: { userId: actor.id, internshipId }, select: { id: true, internshipId: true, createdAt: true } });
  });
}

export async function removeSaved(actor: Actor, value: unknown) {
  if (actor.role !== "USER") throw new AppError(403, "Only students can remove bookmarks.");
  const id = objectId(value);
  const removed = await prisma.savedInternship.deleteMany({ where: { id, userId: actor.id } });
  if (!removed.count) throw new AppError(404, "Bookmark not found.");
  return { id };
}
