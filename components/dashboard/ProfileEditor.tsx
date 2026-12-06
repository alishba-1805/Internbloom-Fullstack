"use client";

import { useState, type FormEvent } from "react";
import { saveProfile } from "@/app/actions/mutations";
import ActionForm from "@/components/forms/ActionForm";
import { cvMaxBytes, type CvSuggestions, type ProfileDraft } from "@/lib/cv-profile";

const fields = [
  { name: "name", label: "Full name", max: 100 },
  { name: "university", label: "University", max: 120 },
  { name: "degree", label: "Degree", max: 120 },
  { name: "semester", label: "Semester", max: 12 },
] as const;

export default function ProfileEditor({ initial }: { initial: ProfileDraft }) {
  const [profile, setProfile] = useState(initial);
  const [suggestions, setSuggestions] = useState<CvSuggestions>({});
  const [selected, setSelected] = useState<CvSuggestions>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function reviewFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const file = new FormData(form).get("cv");
    setSuggestions({});
    setSelected({});
    setError(false);
    setMessage("");
    if (!(file instanceof File) || !file.size || file.size > cvMaxBytes) {
      setError(true);
      setMessage("Choose a nonempty PDF or DOCX file of 2 MB or less.");
      return;
    }
    const extension = file.name.toLowerCase().split(".").at(-1);
    const type = extension === "pdf" ? "application/pdf" : extension === "docx"
      ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : "";
    if (!type) {
      setError(true);
      setMessage("Choose a PDF or DOCX file.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/profile/cv", { method: "POST", headers: { "Content-Type": type }, body: file });
      const result: { data?: CvSuggestions; error?: string } = await response.json();
      if (!response.ok || !result.data) {
        setError(true);
        setMessage(result.error ?? "Could not read that CV. Enter your details manually.");
        return;
      }
      setSuggestions(result.data);
      setSelected(result.data);
      setMessage(Object.keys(result.data).length ? "Review the suggested fields below." :
        "No clearly labelled profile fields were found. You can enter them manually.");
    } catch {
      setError(true);
      setMessage("Could not import the CV. Try again or enter your details manually.");
    } finally {
      form.reset();
      setBusy(false);
    }
  }

  return (
    <div className="profile-layout">
      <section className="card" aria-labelledby="profile-details">
        <h2 className="detail-title" id="profile-details">Personal and academic details</h2>
        <ActionForm action={saveProfile} label="Save profile">
          {fields.map(field => <div key={field.name}>
            <label htmlFor={`profile-${field.name}`} className="label">{field.label}</label>
            <input
              id={`profile-${field.name}`} name={field.name} className="input" value={profile[field.name]}
              type={field.name === "semester" ? "number" : "text"}
              required={field.name === "name"}
              min={field.name === "semester" ? 1 : undefined} max={field.name === "semester" ? 12 : undefined}
              minLength={field.name === "semester" ? undefined : 2} maxLength={field.name === "semester" ? undefined : field.max}
              onChange={event => setProfile({ ...profile, [field.name]: event.target.value })}
            />
          </div>)}
        </ActionForm>
      </section>

      <section className="card space-y-4" id="cv" aria-labelledby="cv-title">
        <h2 id="cv-title" className="detail-title">Import details from your CV</h2>
        <p className="text-sm text-muted">Upload a text-based PDF or DOCX up to 2 MB. The file is used for this preview and is not saved.</p>
        <form onSubmit={reviewFile} className="space-y-3">
          <label htmlFor="profile-cv" className="label">CV file</label>
          <input id="profile-cv" name="cv" type="file" className="input" accept=".pdf,.docx" required disabled={busy} />
          <button type="submit" className="btn btn-secondary" disabled={busy}>{busy ? "Reading CV…" : "Review CV suggestions"}</button>
        </form>
        {message && <p role={error ? "alert" : "status"} className={error ? "form-error" : "text-sm text-muted"}>{message}</p>}
        {Object.keys(suggestions).length > 0 && <fieldset className="profile-suggestions space-y-3">
          <legend className="font-semibold text-forest">Suggested profile details</legend>
          <p className="text-sm text-muted">Choose the fields to copy. You can edit them before saving the profile.</p>
          {fields.filter(field => suggestions[field.name]).map(field => <label key={field.name} className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 accent-leaf" checked={Boolean(selected[field.name])}
              onChange={event => setSelected({ ...selected, [field.name]: event.target.checked ? suggestions[field.name] : undefined })} />
            <span><strong>{field.label}</strong> {suggestions[field.name]}</span>
          </label>)}
          <button type="button" className="btn btn-secondary" disabled={!Object.values(selected).some(Boolean)} onClick={() => {
            setProfile(current => ({
              name: selected.name ?? current.name,
              university: selected.university ?? current.university,
              degree: selected.degree ?? current.degree,
              semester: selected.semester ?? current.semester,
            }));
            setSuggestions({});
            setSelected({});
            setMessage("Suggestions copied into the form. Review your details, then choose Save profile.");
          }}>Copy selected fields</button>
        </fieldset>}
      </section>
    </div>
  );
}
