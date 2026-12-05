import { requireActor } from "@/lib/auth";
import { createListing, searchListings } from "@/lib/internships";
import { jsonBody, respond } from "@/lib/http";

export function GET(request: Request) {
  return respond(() => searchListings(Object.fromEntries(new URL(request.url).searchParams)));
}

export function POST(request: Request) {
  return respond(async () => {
    const actor = await requireActor("EMPLOYER", "ADMIN");
    return createListing(actor, await jsonBody(request));
  }, 201);
}
