import Image from "next/image";
import Link from "next/link";
import CareerScene from "@/components/CareerScene";
import CompanyLogo from "@/components/CompanyLogo";
import InternshipCard from "@/components/InternshipCard";
import { getCurrentUser } from "@/lib/auth";
import { publicCompanies } from "@/lib/companies";
import { listingFields, openListings } from "@/lib/internships";
import { prisma } from "@/lib/prisma";
import { dashboardPath } from "@/lib/session-paths";

export const metadata = { title: "InternBloom | Internships for students in Pakistan" };

const journey = [
  ["Discover opportunities", "Search by the work you want to do, the skills you already have, or the city where you study."],
  ["Find the right match", "Compare work arrangements, stipends and requirements, then save the roles you want to revisit."],
  ["Submit your application", "Complete your student profile and tell the employer what interests you about the role."],
  ["Follow your progress", "See what you applied for and follow each decision from your workspace."],
];

export default async function HomePage() {
  const where = openListings();
  const [featured, companies, groups, user] = await Promise.all([
    prisma.internship.findMany({ where, orderBy: [{ postedDate: "desc" }, { id: "desc" }], take: 4, select: listingFields }),
    publicCompanies(),
    prisma.internship.groupBy({ by: ["field"], where, _count: { _all: true }, orderBy: { field: "asc" } }),
    getCurrentUser(),
  ]);
  const fields = groups.map(group => ({ name: group.field, count: group._count._all }));
  const total = fields.reduce((count, field) => count + field.count, 0);

  return (
    <div className="career-home">
      <section className="career-hero" aria-labelledby="career-title">
        <div className="career-hero-backdrop" aria-hidden="true">
          <Image src="/images/career-universe.webp" alt="" fill sizes="100vw" preload />
        </div>
        <div className="career-hero-grid container-page">
          <div className="career-hero-copy">
            <p className="career-wordmark">Intern<span>Bloom</span></p>
            <h1 id="career-title">Your first role.<br />A wider world.</h1>
            <p className="career-intro">Explore internships in Pakistan and take your first step from university into work.</p>
            <form action="/internships" className="career-search">
              <label className="sr-only" htmlFor="hero-search">Search by title, company or skill</label>
              <input id="hero-search" className="input" name="q" maxLength={100} placeholder="Title, company or skill" />
              <button className="btn btn-primary" type="submit">Find internships <span aria-hidden="true">↗</span></button>
            </form>
            <Link href="#new-opportunities" className="career-hero-jump"><span aria-hidden="true">↓</span> See what’s open</Link>
          </div>
          <CareerScene fields={[...fields].sort((a, b) => b.count - a.count).slice(0, 3)} />
        </div>
        <div className="container-page career-index">
          <span><strong>{total}</strong> open internships</span>
          <span><strong>{fields.length}</strong> career fields</span>
          <Link href="/companies"><strong>{companies.length}</strong> demo companies <span aria-hidden="true">↗</span></Link>
        </div>
      </section>

      <section id="new-opportunities" className="container-page career-section" aria-labelledby="recent-title">
        <header className="career-section-head">
          <h2 id="recent-title">Recently posted</h2>
          <Link href="/internships">Browse all internships <span aria-hidden="true">↗</span></Link>
        </header>
        {featured.length ? <div className="featured-roles">
          {featured.map((row, index) => <InternshipCard internship={row} key={row.id} featured={index === 0} />)}
        </div> : <p className="text-muted">Check back for new internships.</p>}
      </section>

      <section className="career-fields-band" aria-labelledby="fields-title">
        <div className="container-page career-section career-fields">
          <header className="career-section-head">
            <h2 id="fields-title">Explore by field</h2>
            <p>Start with a subject you want to work in.</p>
          </header>
          {fields.length ? <ul className="career-field-list">
            {fields.map(field => <li key={field.name}>
              <Link href={`/internships?field=${encodeURIComponent(field.name)}`}>
                <span className="field-coordinate" aria-hidden="true" />
                <span>{field.name}</span>
                <small>{field.count} open</small>
                <span className="field-link-arrow" aria-hidden="true">↗</span>
              </Link>
            </li>)}
          </ul> : <p className="text-muted">Career fields appear as new opportunities open.</p>}
        </div>
      </section>

      <section className="container-page career-section career-journey" aria-labelledby="journey-title">
        <header>
          <h2 id="journey-title">From search to<br />first application.</h2>
          <Link className="career-text-link" href="/internships">Start with a role <span aria-hidden="true">↗</span></Link>
        </header>
        <ol className="journey-line">
          {journey.map(([title, copy], index) => <li key={title}>
            <span className="journey-number" aria-hidden="true">0{index + 1}</span>
            <div><h3>{title}</h3><p>{copy}</p></div>
          </li>)}
        </ol>
      </section>

      <section className="container-page career-section" aria-labelledby="companies-title">
        <header className="career-section-head">
          <h2 id="companies-title">Meet the teams</h2>
          <Link href="/companies">Company directory <span aria-hidden="true">↗</span></Link>
        </header>
        <ul className="career-company-list">
          {companies.slice(0, 4).map(company => <li key={company.id}><Link href={`/companies/${company.slug}`}>
            <CompanyLogo company={company} size={48} />
            <span><strong>{company.name}</strong><small>{company.industry} · {company.location}</small></span>
            <span>{company._count.internships} open <span aria-hidden="true">↗</span></span>
          </Link></li>)}
        </ul>
      </section>

      <section className="career-closing">
        <div className="container-page">
          <h2>Ready to take<br />the first step?</h2>
          <div>
            <Link className="btn btn-primary" href={user ? dashboardPath(user.role) : "/register"}>
              {user ? "Open your workspace" : "Create a student account"} <span aria-hidden="true">↗</span>
            </Link>
            {!user && <Link className="career-text-link" href="/login?callbackUrl=%2Femployer">Employer sign in <span aria-hidden="true">↗</span></Link>}
          </div>
        </div>
      </section>
    </div>
  );
}
