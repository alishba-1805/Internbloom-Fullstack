import { registerStudent } from "@/lib/accounts";
import { jsonBody, respond } from "@/lib/http";

export function POST(request: Request) {
  return respond(async () => registerStudent(await jsonBody(request)), 201);
}
