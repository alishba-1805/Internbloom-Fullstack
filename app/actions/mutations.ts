"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireActor } from "@/lib/auth";
import { assignEmployer, updateProfile } from "@/lib/accounts";
import { applyFor, changeApplication, removeSaved, saveInternship } from "@/lib/applications";
import { AppError, publicError } from "@/lib/errors";
import { createCompany, updateCompany, uploadCompanyLogo } from "@/lib/companies";
import { createListing, deleteListing, updateListing } from "@/lib/internships";
import type { FormState } from "@/types/form";

async function run(operation: () => Promise<FormState>): Promise<FormState> {
  try {
    const result = await operation();
    revalidatePath("/", "layout");
    return result;
  } catch (error) {
    return { error: publicError(error).message };
  }
}

function id(form: FormData) {
  const value = form.get("id");
  if (typeof value !== "string" || !value) throw new AppError(400, "A record ID is required.");
  return value;
}

export async function submitApplication(_previous: FormState, form: FormData) {
  return run(async () => {
    const row = await applyFor(await requireActor("USER"), Object.fromEntries(form));
    return { success: "Application submitted.", href: `/dashboard/applications/${row.id}` };
  });
}

export async function reviewApplication(_previous: FormState, form: FormData) {
  return run(async () => {
    await changeApplication(await requireActor("ADMIN", "EMPLOYER"), id(form), { status: form.get("status") });
    return { success: "Application status updated." };
  });
}

export async function withdrawApplication(_previous: FormState, form: FormData) {
  return run(async () => {
    await changeApplication(await requireActor("USER"), id(form), { status: "WITHDRAWN" });
    return { success: "Application withdrawn." };
  });
}

export async function saveOpportunity(_previous: FormState, form: FormData) {
  return run(async () => {
    await saveInternship(await requireActor("USER"), id(form));
    return { success: "Internship saved." };
  });
}

export async function removeBookmark(_previous: FormState, form: FormData) {
  return run(async () => {
    await removeSaved(await requireActor("USER"), id(form));
    return { success: "Bookmark removed." };
  });
}

export async function saveProfile(_previous: FormState, form: FormData) {
  return run(async () => {
    const fields = ["name", "university", "degree", "semester"];
    const input = Object.fromEntries(fields.flatMap(field => {
      const value = form.get(field);
      return typeof value === "string" && value.trim() ? [[field, value]] : [];
    }));
    await updateProfile(await requireActor("USER"), input);
    return { success: "Profile updated." };
  });
}

export async function addInternship(_previous: FormState, form: FormData) {
  return run(async () => {
    const actor = await requireActor("ADMIN", "EMPLOYER");
    const row = await createListing(actor, Object.fromEntries(form));
    const area = actor.role === "ADMIN" ? "admin" : "employer";
    return { success: "Internship created.", href: `/${area}/internships/${row.id}/edit` };
  });
}

export async function editInternship(_previous: FormState, form: FormData) {
  return run(async () => {
    await updateListing(await requireActor("ADMIN", "EMPLOYER"), id(form), Object.fromEntries(form));
    return { success: "Internship updated." };
  });
}

export async function removeInternship(_previous: FormState, form: FormData) {
  const result = await run(async () => {
    const actor = await requireActor("ADMIN", "EMPLOYER");
    await deleteListing(actor, id(form));
    return { href: actor.role === "ADMIN" ? "/admin/internships?notice=deleted" : "/employer/internships?notice=deleted" };
  });
  if (result.href) redirect(result.href);
  return result;
}

export async function addCompany(_previous: FormState, form: FormData) {
  return run(async () => {
    const row = await createCompany(await requireActor("ADMIN"), Object.fromEntries(form));
    return { success: "Company added.", href: `/admin/companies/${row.id}` };
  });
}

export async function editCompany(_previous: FormState, form: FormData) {
  return run(async () => {
    await updateCompany(await requireActor("ADMIN", "EMPLOYER"), id(form), Object.fromEntries(form));
    return { success: "Company profile updated." };
  });
}

export async function uploadLogo(_previous: FormState, form: FormData) {
  return run(async () => {
    await uploadCompanyLogo(await requireActor("ADMIN", "EMPLOYER"), id(form), form.get("logo"));
    return { success: "Company logo uploaded." };
  });
}

export async function setEmployer(_previous: FormState, form: FormData) {
  return run(async () => {
    await assignEmployer(await requireActor("ADMIN"), Object.fromEntries(form));
    return { success: "Employer assignment updated." };
  });
}
