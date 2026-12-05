import "server-only";
import { Prisma } from "@prisma/client";
import { hash } from "bcryptjs";
import { safeUser, type Actor } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { emailAddress, integer, objectId, text, validPassword, type Input } from "@/lib/validation";

export async function registerStudent(input: Input) {
  const name = text(input.name, "Full name", 2, 100);
  const email = emailAddress(input.email);
  const { password } = input;
  if (!validPassword(password) || password.length < 12) {
    throw new AppError(400, "Use a password with at least 12 characters and at most 72 UTF-8 bytes.");
  }
  if (password !== input.confirmPassword) throw new AppError(400, "The passwords do not match.");
  try {
    return await prisma.user.create({
      data: { email, name, passwordHash: await hash(password, 12), role: "USER" }, select: safeUser,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AppError(409, "An account already uses this email. Sign in instead.");
    }
    throw error;
  }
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
