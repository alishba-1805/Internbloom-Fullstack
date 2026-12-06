import "server-only";
import { v2 as cloudinary } from "cloudinary";
import sharp from "sharp";
import type { Actor } from "@/lib/auth";
import { cities } from "@/data/catalog-options";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { companyFields, listingFields, openListings } from "@/lib/internships";
import { identifier, option, slugify, text, type Input } from "@/lib/validation";

export async function publicCompanies() {
  return prisma.company.findMany({
    orderBy: { name: "asc" },
    select: { ...companyFields, _count: { select: { internships: { where: openListings() } } } },
  });
}

export async function publicCompany(id: string) {
  const company = await prisma.company.findUnique({
    where: identifier(id),
    select: {
      ...companyFields,
      internships: { where: openListings(), select: listingFields, orderBy: { postedDate: "desc" } },
    },
  });
  if (!company) throw new AppError(404, "Company not found.");
  return company;
}

export function companyData(input: Input) {
  return {
    name: text(input.name, "Company name", 2, 100),
    industry: text(input.industry, "Industry", 2, 100),
    location: option(input.location, "city", cities),
    description: text(input.description, "Description", 20, 2000),
    culture: text(input.culture, "Culture", 20, 2000),
  };
}

export function companySlug(name: string) {
  const normalized = slugify(name);
  const slug = /^[a-f0-9]{24}$/.test(normalized) ? `company-${normalized}` : normalized;
  if (!slug) throw new AppError(400, "Include letters or numbers in the company name.");
  return slug;
}

export async function createCompany(actor: Actor, input: Input) {
  if (actor.role !== "ADMIN") throw new AppError(403, "Only administrators can create companies.");
  const data = companyData(input);
  return prisma.company.create({ data: { ...data, slug: companySlug(data.name) }, select: companyFields });
}

async function companyToEdit(actor: Actor, id: string) {
  if (actor.role !== "ADMIN" && actor.role !== "EMPLOYER") throw new AppError(403, "You cannot manage companies.");
  const company = await prisma.company.findFirst({
    where: { AND: [identifier(id), actor.role === "EMPLOYER" ? { id: actor.companyId ?? "000000000000000000000000" } : {}] },
    select: { ...companyFields, logoPublicId: true },
  });
  if (!company) throw new AppError(404, "Company not found.");
  return company;
}

export async function updateCompany(actor: Actor, id: string, input: Input) {
  const company = await companyToEdit(actor, id);
  const values: Input = { ...company };
  for (const key of ["name", "industry", "location", "description", "culture"]) {
    if (input[key] !== undefined) values[key] = input[key];
  }
  return prisma.company.update({ where: { id: company.id }, data: companyData(values), select: companyFields });
}

export const uploadEnabled = () => Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

export async function uploadCompanyLogo(actor: Actor, id: string, file: FormDataEntryValue | null) {
  const company = await companyToEdit(actor, id);
  if (!uploadEnabled()) throw new AppError(503, "Logo uploads are unavailable until image storage is configured.");
  if (!(file instanceof File) || !file.size || file.size > 2 * 1024 * 1024) {
    throw new AppError(400, "Choose an image up to 2 MB.");
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  let type: string | undefined;
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) type = "image/png";
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) type = "image/jpeg";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") type = "image/webp";
  if (!type || file.type !== type) throw new AppError(400, "Choose a valid PNG, JPEG or WebP image.");
  const image = await sharp(bytes, { limitInputPixels: 16_000_000, failOn: "error" })
    .rotate().resize({ width: 512, height: 512, fit: "inside", withoutEnlargement: true }).webp().toBuffer()
    .catch(() => { throw new AppError(400, "Choose a readable image up to 16 megapixels."); });
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  const uploaded = await cloudinary.uploader.upload(`data:image/webp;base64,${image.toString("base64")}`, {
    folder: "internbloom/company-logos", resource_type: "image", allowed_formats: ["webp"],
  }).catch(() => { throw new AppError(502, "The image service could not process this file."); });
  try {
    const changed = await prisma.company.updateMany({
      where: {
        id: company.id,
        OR: company.logoPublicId === null ? [{ logoPublicId: null }, { logoPublicId: { isSet: false } }] : [{ logoPublicId: company.logoPublicId }],
      },
      data: { logoUrl: uploaded.secure_url, logoPublicId: uploaded.public_id },
    });
    if (!changed.count) throw new AppError(409, "The logo changed. Refresh and try again.");
  } catch (error) {
    await cloudinary.uploader.destroy(uploaded.public_id).catch(() => undefined);
    throw error;
  }
  if (company.logoPublicId) await cloudinary.uploader.destroy(company.logoPublicId).catch(() => undefined);
}
