import { requireActor } from "@/lib/auth";
import { removeSaved } from "@/lib/applications";
import { requireSameOrigin, respond, type RouteId } from "@/lib/http";

export function DELETE(request: Request, { params }: RouteId) {
  return respond(async () => {
    const actor = await requireActor("USER");
    requireSameOrigin(request);
    return removeSaved(actor, (await params).id);
  });
}
