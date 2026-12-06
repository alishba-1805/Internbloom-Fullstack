import { registerAccount } from "@/lib/accounts";
import { jsonBody, respond } from "@/lib/http";

export function POST(request: Request) {
  return respond(async () => registerAccount(await jsonBody(request)), 201);
}
