import Image from "next/image";
import Link from "next/link";
import CompanyCard from "@/components/CompanyCard";
import InternshipCard from "@/components/InternshipCard";
import { getCurrentUser } from "@/lib/auth";
import { publicCompanies } from "@/lib/companies";
import { listingFields, openListings } from "@/lib/internships";
import { prisma } from "@/lib/prisma";
import { dashboardPath } from "@/lib/session-paths";

export const metadata = { title: "InternBloom | Internships for students in Pakistan" };

export default async function HomePage() {
  const where = openListings();
  const [featured, companies, total, groupedFields, user] = await Promise.all([
    prisma.internship.findMany({ where, orderBy: [{ postedDate: "desc" }, { id: "desc" }], take: 3, select: listingFields }),
    publicCompanies(),
    prisma.internship.count({ where }),
    prisma.internship.groupBy({ by: ["field"], where, _count: { _all: true }, orderBy: { field: "asc" } }),
    getCurrentUser(),
  ]);

  return (
    <>
      <section className="hero">
        <div className="container-page hero-grid">
          <div>
            <p className="section-kicker">Your first step towards more.</p>
            <h1>Big careers begin with <em>small opportunities.</em></h1>
            <p className="hero-copy">Find internships that fit your studies, your city, and your schedule. Built for university students in Pakistan.</p>
            <form action="/internships" className="hero-search">
              <label className="sr-only" htmlFor="hero-search">Search by title, company or skill</label>
              <input id="hero-search" name="q" maxLength={100} placeholder="Try React, design, or cybersecurity" />
              <button className="btn btn-primary" type="submit">Find internships</button>
            </form>
            <Link href={user ? dashboardPath(user.role) : "/register"} className="hero-link">
              {user ? "Open your workspace" : "Create your student account"} →
            </Link>
          </div>
          <div className="hero-art">
            <Image src="/images/hero.svg" alt="" width={560} height={460} preload className="h-auto w-full" />
          </div>
        </div>
      </section>
      <div className="container-page">
        <dl className="home-stats">
          <div><dd>{total}</dd><dt>Open internships</dt></div>
          <div><dd>{companies.length}</dd><dt>Demo companies</dt></div>
          <div><dd>{groupedFields.length}</dd><dt>Career fields</dt></div>
        </dl>
      </div>

      <section className="container-page pt-14 md:pt-20">
        <div className="section-top">
          <h2>Recently posted</h2>
          <Link href="/internships">Browse all internships →</Link>
        </div>
        {featured.length ? <div className="grid gap-5 md:grid-cols-3">{featured.map((row) => <InternshipCard internship={row} key={row.id} />)}</div>
          : <p className="card text-muted">There are no open internships right now. Check back for new listings.</p>}
      </section>

      <section className="container-page pt-14">
        <div className="section-top"><h2>Explore by field</h2></div>
        {groupedFields.length ? <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {groupedFields.map((group) => <li key={group.field}>
            <Link href={`/internships?field=${encodeURIComponent(group.field)}`} className="card compact-link">
              <span>{group.field}</span><span className="text-sm text-leaf">{group._count._all} open →</span>
            </Link>
          </li>)}
        </ul> : <p className="text-muted">Career fields appear as new opportunities open.</p>}
      </section>

      <section className="container-page pt-14">
        <div className="section-top"><h2>Meet the companies</h2><Link href="/companies">Company directory →</Link></div>
        <div className="grid gap-5 md:grid-cols-3">
          {companies.slice(0, 3).map((company) => <CompanyCard key={company.id} company={company} internshipCount={company._count.internships} />)}
        </div>
      </section>

      <section className="container-page pt-14">
        <div className="home-process">
          <h2>From finding a role to following up</h2>
          <div className="grid gap-5 md:grid-cols-3">
            <div><h3>Find your fit</h3><p>Compare stipends, location, work arrangements, and the skills each role needs.</p></div>
            <div><h3>Apply with your profile</h3><p>Add your university details once and explain your interest in each internship.</p></div>
            <div><h3>Track your progress</h3><p>Open your workspace for a history of your submissions and decisions.</p></div>
          </div>
        </div>
      </section>
    </>
  );
}
