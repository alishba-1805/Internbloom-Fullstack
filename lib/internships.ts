import "server-only";
import { randomBytes } from "node:crypto";
import type { Prisma, PublicationStatus } from "@prisma/client";
import { cities, internshipFields, workModes } from "@/data/catalog-options";
import type { Actor } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { dateEnd, identifier, integer, list, objectId, option, slugify, text, type Input } from "@/lib/validation";

export const companyFields = {
  id: true, slug: true, name: true, industry: true, location: true, logoUrl: true, description: true, culture: true,
} as const;

export const listingFields = {
  id: true, slug: true, companyId: true, title: true, field: true, location: true, workMode: true,
  duration: true, stipend: true, postedDate: true, deadline: true, description: true,
  responsibilities: true, requirements: true, publicationStatus: true,
  company: { select: companyFields },
  skills: { select: { skill: { select: { name: true } } } },
} as const;

export type Listing = Prisma.InternshipGetPayload<{ select: typeof listingFields }>;
export type CompanySummary = Prisma.CompanyGetPayload<{ select: typeof companyFields }>;
export const openListings = (now = new Date()): Prisma.InternshipWhereInput => ({
  publicationStatus: "PUBLISHED", deadline: { gte: now },
});

const sorts = ["recent", "stipend", "deadline"] as const;
const paidOptions = ["paid", "unpaid"] as const;

export async function searchListings(params: Input) {
  const q = params.q ? text(params.q, "Search", 0, 100) : "";
  const field = params.field ? option(params.field, "field", internshipFields) : undefined;
  const location = params.city ? option(params.city, "city", cities) : undefined;
  const workMode = params.mode ? option(params.mode, "work arrangement", workModes) : undefined;
  const paid = params.paid ? option(params.paid, "stipend filter", paidOptions) : undefined;
  const sort = params.sort ? option(params.sort, "sort order", sorts) : "recent";
  const page = params.page ? integer(params.page, "Page", 1, 1000) : 1;
  const size = 9;
  // Prisma's MongoDB contains filter uses regex internally.
  const query = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = { contains: query, mode: "insensitive" } as const;
  const where: Prisma.InternshipWhereInput = {
    ...openListings(), field, location, workMode,
    stipend: paid === "paid" ? { gt: 0 } : paid === "unpaid" ? 0 : undefined,
    OR: query ? [{ title: match }, { company: { name: match } }, { skills: { some: { skill: { name: match } } } }] : undefined,
  };
  const orderBy = {
    recent: { postedDate: "desc" }, stipend: { stipend: "desc" }, deadline: { deadline: "asc" },
  } as const;
  const [items, total] = await Promise.all([
    prisma.internship.findMany({ where, select: listingFields, orderBy: [orderBy[sort], { id: "desc" }], skip: (page - 1) * size, take: size }),
    prisma.internship.count({ where }),
  ]);
  return { items, total, page, pages: Math.ceil(total / size) };
}

export async function publicListing(id: string) {
  const row = await prisma.internship.findFirst({
    where: { ...identifier(id), publicationStatus: "PUBLISHED" }, select: listingFields,
  });
  if (!row) throw new AppError(404, "Internship not found.");
  return row;
}

export function managementScope(actor: Actor): Prisma.InternshipWhereInput {
  if (actor.role === "ADMIN") return {};
  if (actor.role !== "EMPLOYER" || !actor.companyId) throw new AppError(403, "An assigned employer or administrator is required.");
  return { companyId: actor.companyId };
}

export async function managedListing(actor: Actor, id: string) {
  const row = await prisma.internship.findFirst({
    where: { ...identifier(id), ...managementScope(actor) }, select: { ...listingFields, revision: true },
  });
  if (!row) throw new AppError(404, "Internship not found.");
  return row;
}

const publicationStatuses = ["DRAFT", "PENDING", "PUBLISHED", "CLOSED"] as const;
const employerTransitions: Record<PublicationStatus, PublicationStatus[]> = {
  DRAFT: ["PENDING"], PENDING: ["DRAFT"], PUBLISHED: ["CLOSED"], CLOSED: ["DRAFT"],
};
const adminTransitions: Record<PublicationStatus, PublicationStatus[]> = {
  DRAFT: ["PENDING", "PUBLISHED"], PENDING: ["DRAFT", "PUBLISHED"], PUBLISHED: ["CLOSED"], CLOSED: ["DRAFT"],
};

export function publicationChoices(role: Actor["role"], current: PublicationStatus) {
  return (role === "ADMIN" ? adminTransitions : employerTransitions)[current];
}

function details(input: Input) {
  return {
    title: text(input.title, "Title", 3, 100),
    field: option(input.field, "field", internshipFields),
    location: option(input.location, "city", cities),
    workMode: option(input.workMode, "work arrangement", workModes),
    duration: text(input.duration, "Duration", 2, 50),
    stipend: integer(input.stipend, "Monthly stipend", 0, 1_000_000),
    deadline: dateEnd(input.deadline),
    description: text(input.description, "Description", 20, 4000),
    responsibilities: list(input.responsibilities, "Responsibilities", 15),
    requirements: list(input.requirements, "Requirements", 15),
  };
}

async function skillLinks(tx: Prisma.TransactionClient, names: string[]) {
  const unique = new Map(names.map((name) => [name.toLowerCase(), name]));
  const links = [];
  for (const [key, name] of unique) {
    const skill = await tx.skill.upsert({ where: { key }, update: {}, create: { key, name }, select: { id: true } });
    links.push({ skillId: skill.id });
  }
  return links;
}

export async function createListing(actor: Actor, input: Input) {
  const scope = managementScope(actor);
  const companyId = actor.role === "ADMIN" ? objectId(input.companyId) : String(scope.companyId);
  if (!(await prisma.company.findUnique({ where: { id: companyId }, select: { id: true } }))) {
    throw new AppError(404, "Company not found.");
  }
  const data = details(input);
  if (data.deadline <= new Date()) throw new AppError(400, "Set a deadline in the future.");
  const status = input.publicationStatus === undefined ? "DRAFT" : option(input.publicationStatus, "publication status", publicationStatuses);
  if (status === "CLOSED" || (status === "PUBLISHED" && actor.role !== "ADMIN")) {
    throw new AppError(403, "This listing must go through moderation.");
  }
  const skills = list(input.skills, "Skills", 15, ",");
  const slug = `${slugify(data.title) || "internship"}-${randomBytes(4).toString("hex")}`;
  return prisma.$transaction(async (tx) => tx.internship.create({
    data: { ...data, slug, companyId, publicationStatus: status, skills: { create: await skillLinks(tx, skills) } },
    select: listingFields,
  }));
}

const editable = [
  "title", "field", "location", "workMode", "duration", "stipend", "deadline", "description",
  "responsibilities", "requirements", "skills",
] as const;

export async function updateListing(actor: Actor, id: string, input: Input) {
  const row = await managedListing(actor, id);
  const status = input.publicationStatus === undefined
    ? row.publicationStatus : option(input.publicationStatus, "publication status", publicationStatuses);
  const makeChanges = editable.some((key) => input[key] !== undefined);
  if (!makeChanges && status === row.publicationStatus) throw new AppError(400, "Provide a listing change.");
  if (status !== row.publicationStatus && !publicationChoices(actor.role, row.publicationStatus).includes(status)) {
    throw new AppError(403, "That publication change is unavailable.");
  }
  if (actor.role === "EMPLOYER" && makeChanges && row.publicationStatus !== "DRAFT") {
    throw new AppError(409, "Return the listing to draft before editing its content.");
  }
  if (input.companyId !== undefined && objectId(input.companyId) !== row.companyId) {
    throw new AppError(409, "The company cannot be changed after the listing is created.");
  }
  const values: Input = { ...row, deadline: row.deadline.toISOString().slice(0, 10) };
  for (const key of editable) {
    if (input[key] !== undefined) values[key] = input[key];
  }
  const data = makeChanges ? details(values) : {};
  const deadline = dateEnd(values.deadline);
  if ((input.deadline !== undefined || status === "PENDING" || (status === "PUBLISHED" && status !== row.publicationStatus)) && deadline <= new Date()) {
    throw new AppError(400, "Set a deadline in the future before publishing or submitting.");
  }
  const names = input.skills === undefined ? null : list(input.skills, "Skills", 15, ",");
  return prisma.$transaction(async (tx) => {
    const changed = await tx.internship.updateMany({
      where: { id: row.id, revision: row.revision, ...managementScope(actor) },
      data: {
        ...data, publicationStatus: status, revision: { increment: 1 },
        ...(status === "PUBLISHED" && row.publicationStatus !== status ? { postedDate: new Date() } : {}),
      },
    });
    if (!changed.count) throw new AppError(409, "The listing changed. Refresh and try again.");
    if (names) {
      await tx.internshipSkill.deleteMany({ where: { internshipId: row.id } });
      const links = await skillLinks(tx, names);
      await tx.internshipSkill.createMany({ data: links.map((link) => ({ ...link, internshipId: row.id })) });
    }
    return tx.internship.findUniqueOrThrow({ where: { id: row.id }, select: listingFields });
  });
}

export async function deleteListing(actor: Actor, id: string) {
  const row = await managedListing(actor, id);
  if (!["DRAFT", "CLOSED"].includes(row.publicationStatus)) throw new AppError(409, "Close the listing or move it to draft before deleting it.");
  return prisma.$transaction(async (tx) => {
    // Take the same document write as saves and applications before checking references.
    const changed = await tx.internship.updateMany({
      where: { id: row.id, revision: row.revision }, data: { revision: { increment: 1 } },
    });
    if (!changed.count) throw new AppError(409, "The listing changed. Refresh and try again.");
    const [applications, saved] = await Promise.all([
      tx.application.count({ where: { internshipId: row.id } }),
      tx.savedInternship.count({ where: { internshipId: row.id } }),
    ]);
    if (applications || saved) throw new AppError(409, "This listing has applications or bookmarks. Keep it closed to preserve their history.");
    await tx.internshipSkill.deleteMany({ where: { internshipId: row.id } });
    await tx.internship.delete({ where: { id: row.id } });
    return { id: row.id };
  });
}
