import type { Role } from "@prisma/client";

export function dashboardPath(role: Role) {
  if (role === "ADMIN") return "/admin";
  if (role === "EMPLOYER") return "/employer";
  return "/dashboard";
}

export function safeCallback(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 1500 || !value.startsWith("/") ||
      /^\/\//.test(value) || /[\\\u0000-\u0020\u007f]/.test(value) || /%(?:2f|5c|0d|0a)/i.test(value)) return null;
  const parsed = new URL(value, "https://internbloom.invalid");
  if (parsed.origin !== "https://internbloom.invalid" ||
      !/^\/(?:dashboard|admin|employer|apply|internships|companies)(?:\/|$)/.test(parsed.pathname)) return null;
  return parsed.pathname + parsed.search;
}

export function canOpen(role: Role, path: string) {
  if (/^\/admin(?:\/|\?|$)/.test(path)) return role === "ADMIN";
  if (/^\/employer(?:\/|\?|$)/.test(path)) return role === "EMPLOYER";
  if (/^\/(?:dashboard|apply)(?:\/|\?|$)/.test(path)) return role === "USER";
  return true;
}
