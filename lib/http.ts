import "server-only";
import { AppError, publicError } from "@/lib/errors";
import { inputObject } from "@/lib/validation";

export type RouteId = { params: Promise<{ id: string }> };
const headers = { "Cache-Control": "no-store" };

export async function respond(operation: () => Promise<unknown>, status = 200) {
  try {
    return Response.json({ data: await operation() }, { status, headers });
  } catch (error) {
    const problem = publicError(error);
    return Response.json({ error: problem.message }, { status: problem.status, headers });
  }
}

export function requireSameOrigin(request: Request) {
  const configured = process.env.AUTH_URL;
  if (!configured && process.env.NODE_ENV === "production") throw new AppError(503, "Set the application origin before enabling writes.");
  const origin = new URL(configured || request.url).origin;
  if (request.headers.get("origin") !== origin || request.headers.get("sec-fetch-site") === "cross-site") {
    throw new AppError(403, "This request must come from InternBloom.");
  }
}

export async function jsonBody(request: Request) {
  requireSameOrigin(request);
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json") throw new AppError(400, "Send an application/json request.");
  const reader = request.body?.getReader();
  if (!reader) throw new AppError(400, "A JSON body is required.");
  let received = 0;
  const decoder = new TextDecoder();
  let source = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > 32_768) {
      await reader.cancel();
      throw new AppError(400, "This request is too large.");
    }
    source += decoder.decode(value, { stream: true });
  }
  try {
    return inputObject(JSON.parse(source + decoder.decode()));
  } catch {
    throw new AppError(400, "Send a valid JSON object.");
  }
}
