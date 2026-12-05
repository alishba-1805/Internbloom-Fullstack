"use client";

import Link from "next/link";
import { useActionState, useRef, type ReactNode } from "react";
import type { FormState } from "@/types/form";

export default function ActionForm({ action, label, children, confirm, className = "space-y-4", secondary = false }:
  { action: (state: FormState, form: FormData) => Promise<FormState>; label: string; children?: ReactNode;
    confirm?: string; className?: string; secondary?: boolean }) {
  const [state, submit, pending] = useActionState(action, {});
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);

  return (
    <form ref={form} action={submit} className={className}>
      <fieldset disabled={pending} className="min-w-0 space-y-4">
        {children}
        <button
          className={`btn ${secondary ? "btn-secondary" : "btn-primary"}`}
          type={confirm ? "button" : "submit"}
          onClick={confirm ? () => dialog.current?.showModal() : undefined}
        >
          {pending ? "Working…" : label}
        </button>
      </fieldset>
      <div aria-live="polite" className="text-sm">
        {state.error && <p className="form-error" role="alert">{state.error}</p>}
        {state.success && <p className="form-success">{state.success} {state.href &&
          <Link className="ml-1 font-semibold underline" href={state.href}>Open record →</Link>}</p>}
      </div>
      {confirm && <dialog ref={dialog} aria-label="Confirm action" className="action-dialog">
        <p className="mb-5 leading-7">{confirm}</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-secondary" onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={() => {
            dialog.current?.close();
            form.current?.requestSubmit();
          }}>{label}</button>
        </div>
      </dialog>}
    </form>
  );
}
