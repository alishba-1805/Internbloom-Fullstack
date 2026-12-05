import { requireActor } from "@/lib/auth";
import { publicCompany, updateCompany } from "@/lib/companies";
import { jsonBody, respond, type RouteId } from "@/lib/http";

export function GET(_request: Request, { params }: RouteId) {
  return respond(async () => publicCompany((await params).id));
}

export function PATCH(request: Request, { params }: RouteId) {
  return respond(async () => {
    const actor = await requireActor("EMPLOYER", "ADMIN");
    return updateCompany(actor, (await params).id, await jsonBody(request));
  });
}
