import { requireActor } from "@/lib/auth";
import { importCv } from "@/lib/cv-import";
import { cvMaxBytes } from "@/lib/cv-profile";
import { AppError } from "@/lib/errors";
import { requireSameOrigin, respond } from "@/lib/http";

export const runtime = "nodejs";
export const maxDuration = 10;

export function POST(request: Request) {
  return respond(async () => {
    await requireActor("USER");
    requireSameOrigin(request);
    const type = request.headers.get("content-type")?.split(";")[0].trim();
    if (type !== "application/pdf" && type !== "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
      throw new AppError(415, "Choose a text-based PDF or DOCX file.");
    }
    if (Number(request.headers.get("content-length")) > cvMaxBytes) throw new AppError(413, "Choose a file of 2 MB or less.");
    const reader = request.body?.getReader();
    if (!reader) throw new AppError(400, "Choose a CV to import.");
    const chunks: Buffer[] = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > cvMaxBytes) {
          await reader.cancel();
          throw new AppError(413, "Choose a file of 2 MB or less.");
        }
        chunks.push(Buffer.from(value));
      }
    } finally {
      reader.releaseLock();
    }
    if (!size) throw new AppError(400, "Choose a nonempty CV.");
    return importCv(Buffer.concat(chunks, size), type);
  });
}
