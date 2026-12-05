"use client";

import { useId, useState } from "react";

export default function Field({ name, label, initial = "", type = "text", choices, placeholder, hint,
  required = true, min, max, minLength, maxLength, autoComplete }:
  { name: string; label: string; initial?: string | number; type?: string;
    choices?: { value: string; label: string }[]; placeholder?: string; hint?: string;
    required?: boolean; min?: number; max?: number; minLength?: number; maxLength?: number; autoComplete?: string }) {
  const id = useId();
  const [value, setValue] = useState(String(initial));
  const shared = { id, name, required, value, className: "input", "aria-describedby": hint ? `${id}-hint` : undefined };

  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {choices ? <select {...shared} onChange={(event) => setValue(event.target.value)}>
        <option value="">{placeholder ?? "Choose an option"}</option>
        {choices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
      </select> : type === "textarea" ?
        <textarea {...shared} rows={4} minLength={minLength} maxLength={maxLength} placeholder={placeholder}
          onChange={(event) => setValue(event.target.value)} /> :
        <input {...shared} type={type} min={min} max={max} minLength={minLength} maxLength={maxLength}
          autoComplete={autoComplete} placeholder={placeholder} onChange={(event) => setValue(event.target.value)} />}
      {hint && <p className="mt-1 text-sm text-muted" id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}
