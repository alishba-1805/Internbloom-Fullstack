import "server-only";
import { Prisma } from "@prisma/client";
import { hash } from "bcryptjs";
import { safeUser, type Actor } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { companyData, companySlug } from "@/lib/companies";
import { prisma } from "@/lib/prisma";
import { emailAddress, integer, objectId, text, validPassword, type Input } from "@/lib/validation";

async function accountDetails(input: Input) {
  // Privileged fields are never read from a public request; reject attempts outright.
  if ("role" in input || "companyId" in input || "userId" in input || "id" in input) {
    throw new AppError(400, "This request contains fields that cannot be set during registration.");
  }
  const name = text(input.name, "Full name", 2, 100);
  const email = emailAddress(input.email);
  const { password } = input;
  if (!validPassword(password) || password.length < 12) {
    throw new AppError(400, "Use a password with at least 12 characters and at most 72 UTF-8 bytes.");
  }
  if (password !== input.confirmPassword) throw new AppError(400, "The passwords do not match.");
  return { name, email, passwordHash: await hash(password, 12) };
}

function duplicate(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    const target = JSON.stringify(error.meta?.target ?? "");
    throw new AppError(409, /slug|name/i.test(target) && !/email/i.test(target)
      ? "A company with this name already exists. Choose a different company name."
      : "An account already uses this email. Sign in instead.");
  }
  throw error;
}

export async function registerStudent(input: Input) {
  const account = await accountDetails(input);
  return prisma.user.create({ data: { ...account, role: "USER" }, select: safeUser }).catch(duplicate);
}

// Creates the employer and a brand-new company together; either both exist or neither does.
export async function registerEmployer(input: Input) {
  const account = await accountDetails(input);
  const company = companyData({ ...input, name: input.companyName });
  const slug = companySlug(company.name);
  return prisma.$transaction(async (tx) => {
    const created = await tx.company.create({ data: { ...company, slug }, select: { id: true } });
    return tx.user.create({
      data: { ...account, role: "EMPLOYER", companyId: created.id }, select: safeUser,
    });
  }).catch(duplicate);
}

export function registerAccount(input: Input) {
  if (input.accountType === "employer") return registerEmployer(input);
  if (input.accountType === undefined || input.accountType === "student") return registerStudent(input);
  throw new AppError(400, "Choose a student or employer account.");
}

export async function updateProfile(actor: Actor, input: Input) {
  const data: Prisma.UserUpdateInput = {};
  if (input.name !== undefined) data.name = text(input.name, "Full name", 2, 100);
  if (actor.role === "USER") {
    if (input.university !== undefined) data.university = text(input.university, "University", 2, 120);
    if (input.degree !== undefined) data.degree = text(input.degree, "Degree", 2, 120);
    if (input.semester !== undefined) data.semester = integer(input.semester, "Semester", 1, 12);
  }
  if (!Object.keys(data).length) throw new AppError(400, "Provide a profile change.");
  return prisma.user.update({ where: { id: actor.id }, data, select: safeUser });
}

export async function assignEmployer(actor: Actor, input: Input) {
  if (actor.role !== "ADMIN") throw new AppError(403, "Only administrators can assign employers.");
  const id = objectId(input.userId);
  const companyId = objectId(input.companyId);
  const [user, company] = await Promise.all([
    prisma.user.findUnique({ where: { id }, select: { role: true } }),
    prisma.company.findUnique({ where: { id: companyId }, select: { id: true } }),
  ]);
  if (!user || !company) throw new AppError(404, "User or company not found.");
  if (user.role === "ADMIN") throw new AppError(409, "Administrator roles are fixed.");
  const changed = await prisma.user.updateMany({
    where: { id, role: { in: ["USER", "EMPLOYER"] } }, data: { role: "EMPLOYER", companyId },
  });
  if (!changed.count) throw new AppError(409, "This account changed. Refresh and try again.");
}
