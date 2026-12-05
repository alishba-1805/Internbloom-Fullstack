"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { googleEnabled, signIn, signOut } from "@/auth";
import { safeCallback } from "@/lib/session-paths";
import { emailAddress, validPassword } from "@/lib/validation";
import { publicError } from "@/lib/errors";
import type { FormState } from "@/types/form";

function destination(form: FormData) {
  const callback = safeCallback(form.get("callbackUrl"));
  return callback ? `/workspace?callbackUrl=${encodeURIComponent(callback)}` : "/workspace";
}

export async function login(_state: FormState, form: FormData): Promise<FormState> {
  const password = form.get("password");
  if (!validPassword(password)) return { error: "Enter your password (up to 72 UTF-8 bytes)." };
  let email: string;
  try {
    email = emailAddress(form.get("email"));
  } catch (error) {
    return { error: publicError(error).message };
  }
  try {
    await signIn("credentials", { email, password, redirectTo: destination(form) });
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    return { error: error.type === "CredentialsSignin" ? "Email or password is incorrect." : "Sign-in is temporarily unavailable." };
  }
  return {};
}

export async function googleLogin(form: FormData) {
  if (!googleEnabled) redirect("/login");
  await signIn("google", { redirectTo: destination(form) });
}

export async function logout() {
  await signOut({ redirectTo: "/" });
}
