import { requireActor } from "@/lib/auth";
import { deleteListing, publicListing, updateListing } from "@/lib/internships";
import { jsonBody, requireSameOrigin, respond, type RouteId } from "@/lib/http";

export function GET(_request: Request, { params }: RouteId) {
  return respond(async () => publicListing((await params).id));
}

export function PATCH(request: Request, { params }: RouteId) {
  return respond(async () => {
    const actor = await requireActor("EMPLOYER", "ADMIN");
    return updateListing(actor, (await params).id, await jsonBody(request));
  });
}

export function DELETE(request: Request, { params }: RouteId) {
  return respond(async () => {
    const actor = await requireActor("EMPLOYER", "ADMIN");
    requireSameOrigin(request);
    return deleteListing(actor, (await params).id);
  });
}
