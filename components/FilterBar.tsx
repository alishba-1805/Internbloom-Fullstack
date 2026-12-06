import Link from "next/link";
import { cities, internshipFields, workModes } from "@/data/catalog-options";

export type SearchValues = Record<string, string | undefined>;

export default function FilterBar({ values }: { values: SearchValues }) {
  return (
    <form action="/internships" className="space-y-4">
      <div className="catalog-filter-controls">
        <label className="label !mb-0 catalog-filter-search">Title, company or skill
          <input name="q" defaultValue={values.q} maxLength={100} placeholder="Search internships" className="input mt-1" />
        </label>
        <Select name="field" label="Field" initial={values.field} options={internshipFields.map((x) => [x, x])} empty="All fields" />
        <Select name="city" label="City" initial={values.city} options={cities.map((x) => [x, x])} empty="All cities" />
        <Select name="mode" label="Work arrangement" initial={values.mode} options={workModes.map((x) => [x, x])} empty="All arrangements" />
        <Select name="paid" label="Stipend" initial={values.paid} options={[["paid", "Paid"], ["unpaid", "Unpaid"]]} empty="Any stipend" />
        <Select name="sort" label="Sort by" initial={values.sort} options={[["stipend", "Highest stipend"], ["deadline", "Closing soon"]]} empty="Most recent" />
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn btn-primary grow">Search</button>
        <Link href="/internships" className="btn btn-secondary">Reset</Link>
      </div>
    </form>
  );
}

function Select({ name, label, initial, options, empty }: {
  name: string; label: string; initial?: string; options: [string, string][]; empty: string;
}) {
  return (
    <label className="label !mb-0">{label}
      <select className="input mt-1" name={name} defaultValue={initial ?? ""}>
        <option value="">{empty}</option>
        {options.map(([value, title]) => <option key={value} value={value}>{title}</option>)}
      </select>
    </label>
  );
}
