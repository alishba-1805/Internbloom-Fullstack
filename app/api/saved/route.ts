import { requireActor } from "@/lib/auth";
import { savedFor, saveInternship } from "@/lib/applications";
import { jsonBody, respond } from "@/lib/http";

export function GET() {
  return respond(async () => savedFor(await requireActor("USER")));
}

export function POST(request: Request) {
  return respond(async () => {
    const actor = await requireActor("USER");
    return saveInternship(actor, (await jsonBody(request)).internshipId);
  }, 201);
}
