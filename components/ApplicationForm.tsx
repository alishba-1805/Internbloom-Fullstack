"use client";

import { useState } from "react";
import { submitApplication } from "@/app/actions/mutations";
import ActionForm from "@/components/forms/ActionForm";

export default function ApplicationForm({ internshipId }: { internshipId: string }) {
  const [motivation, setMotivation] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  return (
    <ActionForm action={submitApplication} label="Submit application">
      <input type="hidden" name="internshipId" value={internshipId} />
      <div>
        <label htmlFor="motivation" className="label">Why are you interested in this role?</label>
        <textarea className="input" id="motivation" name="motivation" value={motivation} required minLength={30}
          aria-describedby="motivation-hint" maxLength={2000} rows={6} onChange={(event) => setMotivation(event.target.value)} />
        <p id="motivation-hint" className="mt-1 text-sm text-muted">Write 30–2,000 characters. {motivation.length} used.</p>
      </div>
      <label className="flex items-start gap-2 text-sm leading-6">
        <input type="checkbox" className="mt-1 size-4 shrink-0 accent-forest" name="confirmed" checked={confirmed} required
          onChange={(event) => setConfirmed(event.target.checked)} />
        I confirm that my profile details are correct and can be shared with this company.
      </label>
    </ActionForm>
  );
}
