import { requireActor } from "@/lib/auth";
import { updateProfile } from "@/lib/accounts";
import { jsonBody, respond } from "@/lib/http";

export function GET() {
  return respond(() => requireActor());
}

export function PATCH(request: Request) {
  return respond(async () => {
    const actor = await requireActor();
    return updateProfile(actor, await jsonBody(request));
  });
}
