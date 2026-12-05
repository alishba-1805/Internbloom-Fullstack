import { requireActor } from "@/lib/auth";
import { applicationDetail, changeApplication } from "@/lib/applications";
import { jsonBody, respond, type RouteId } from "@/lib/http";

export function GET(_request: Request, { params }: RouteId) {
  return respond(async () => applicationDetail(await requireActor(), (await params).id));
}

export function PATCH(request: Request, { params }: RouteId) {
  return respond(async () => {
    const actor = await requireActor();
    return changeApplication(actor, (await params).id, await jsonBody(request));
  });
}
