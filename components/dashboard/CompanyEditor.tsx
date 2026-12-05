import { addCompany, editCompany, uploadLogo } from "@/app/actions/mutations";
import CompanyLogo from "@/components/CompanyLogo";
import ActionForm from "@/components/forms/ActionForm";
import Field from "@/components/forms/Field";
import { cities } from "@/data/catalog-options";
import { uploadEnabled } from "@/lib/companies";
import type { CompanySummary } from "@/lib/internships";

export default function CompanyEditor({ company }: { company?: CompanySummary }) {
  return <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
    <section className="card">
      <h2 className="detail-title">Company information</h2>
      <ActionForm action={company ? editCompany : addCompany} label={company ? "Save company profile" : "Create company"}>
        {company && <input type="hidden" name="id" value={company.id} />}
        <Field name="name" label="Company name" initial={company?.name} minLength={2} maxLength={100} />
        <Field name="industry" label="Industry" initial={company?.industry} minLength={2} maxLength={100} />
        <Field name="location" label="City" initial={company?.location} choices={cities.map((city) => ({ label: city, value: city }))} />
        <Field name="description" label="Company description" type="textarea" initial={company?.description} minLength={20} maxLength={2000} />
        <Field name="culture" label="Working environment" type="textarea" initial={company?.culture} minLength={20} maxLength={2000} />
      </ActionForm>
    </section>
    {company && <section className="card space-y-4">
      <h2 className="detail-title">Company logo</h2>
      <CompanyLogo company={company} size={70} />
      {uploadEnabled() ? <ActionForm action={uploadLogo} label="Upload logo" secondary>
        <input type="hidden" name="id" value={company.id} />
        <label className="label">PNG, JPEG or WebP (up to 2 MB)
          <input name="logo" type="file" className="input mt-1" required accept="image/png,image/jpeg,image/webp" />
        </label>
      </ActionForm> : <p className="text-sm text-muted">Image storage is unavailable in this environment.</p>}
    </section>}
  </div>;
}
