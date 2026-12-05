import "server-only";
import { AppError } from "@/lib/errors";

export type Input = Record<string, unknown>;

export function inputObject(value: unknown): Input {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new AppError(400, "Send a JSON object.");
  return value as Input;
}

const objectIdPattern = /^[a-f\d]{24}$/i;

export function validId(value: unknown): value is string {
  return typeof value === "string" && objectIdPattern.test(value);
}

export function objectId(value: unknown) {
  if (!validId(value)) throw new AppError(400, "Invalid record ID.");
  return value.toLowerCase();
}

export function identifier(value: string) {
  if (objectIdPattern.test(value)) return { id: objectId(value) };
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) || value.length > 120) {
    throw new AppError(400, "Invalid record identifier.");
  }
  return { slug: value };
}

export function text(value: unknown, label: string, min: number, max: number) {
  if (typeof value !== "string" || value.trim().length < min) {
    throw new AppError(400, min === 1 ? `${label} is required.` : `${label} needs at least ${min} characters.`);
  }
  const clean = value.trim();
  if (clean.length > max) throw new AppError(400, `${label} must be at most ${max} characters.`);
  return clean;
}

export function integer(value: unknown, label: string, min: number, max: number) {
  const number = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  if (typeof number !== "number" || !Number.isInteger(number) || number < min || number > max) {
    throw new AppError(400, `${label} must be a whole number from ${min} to ${max}.`);
  }
  return number;
}

export function option<T extends string>(value: unknown, label: string, values: readonly T[]): T {
  const selected = values.find((candidate) => candidate === value);
  if (selected === undefined) throw new AppError(400, `Choose a valid ${label}.`);
  return selected;
}

export function emailAddress(value: unknown) {
  const email = text(value, "Email", 1, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError(400, "Enter a valid email address.");
  return email;
}

export function validPassword(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && Buffer.byteLength(value, "utf8") <= 72;
}

export function dateEnd(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new AppError(400, "Enter a valid deadline.");
  const day = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== value) throw new AppError(400, "Enter a valid deadline.");
  return new Date(`${value}T23:59:59.999+05:00`);
}

export function list(value: unknown, label: string, max: number, separator = "\n") {
  const items = typeof value === "string" ? value.split(separator).filter((item) => item.trim()) : value;
  if (!Array.isArray(items) || !items.length || items.length > max) {
    throw new AppError(400, `Enter 1 to ${max} items for ${label.toLowerCase()}.`);
  }
  return items.map((item) => text(item, label, 1, 240));
}

export function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 88).replace(/-$/, "");
}
