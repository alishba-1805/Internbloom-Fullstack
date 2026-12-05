import { requireActor } from "@/lib/auth";
import { applicationsFor, applyFor } from "@/lib/applications";
import { jsonBody, respond } from "@/lib/http";

export function GET() {
  return respond(async () => applicationsFor(await requireActor()));
}

export function POST(request: Request) {
  return respond(async () => {
    const actor = await requireActor("USER");
    return applyFor(actor, await jsonBody(request));
  }, 201);
}
