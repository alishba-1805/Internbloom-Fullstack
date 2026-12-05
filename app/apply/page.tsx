import Link from "next/link";
import ApplicationWorkspace from "@/components/ApplicationWorkspace";
import PageHeader from "@/components/PageHeader";
import { requirePage } from "@/lib/auth";
import { publicListing } from "@/lib/internships";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Apply for an internship" };

export default async function ApplyPage({ searchParams }: { searchParams: Promise<{ internship?: string }> }) {
  const value = (await searchParams).internship;
  const slug = typeof value === "string" ? value : "";
  const actor = await requirePage("USER", slug ? `/apply?internship=${encodeURIComponent(slug)}` : "/apply");
  let row;
  try {
    if (slug) row = await publicListing(slug);
  } catch (error) {
    if (!(error instanceof AppError) || ![400, 404].includes(error.status)) throw error;
  }
  const existing = row && await prisma.application.findUnique({
    where: { userId_internshipId: { userId: actor.id, internshipId: row.id } }, select: { id: true },
  });
  return <>
    <PageHeader title="Apply for an internship" description="Review the information that will be shared with the hiring team." />
    {row ? <ApplicationWorkspace actor={actor} row={row} existing={existing?.id} /> : <div className="container-page pt-8">
      <div className="card space-y-4">
        <p className="text-muted">{slug ? "This opportunity is unavailable." : "Choose an open internship to start an application."}</p>
        <Link className="btn btn-primary" href="/internships">Browse internships</Link>
      </div>
    </div>}
  </>;
}
