import { requireActor } from "@/lib/auth";
import { createCompany, publicCompanies } from "@/lib/companies";
import { jsonBody, respond } from "@/lib/http";

export function GET() {
  return respond(publicCompanies);
}

export function POST(request: Request) {
  return respond(async () => {
    const actor = await requireActor("ADMIN");
    return createCompany(actor, await jsonBody(request));
  }, 201);
}
