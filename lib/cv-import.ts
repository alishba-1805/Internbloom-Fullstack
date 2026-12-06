import "server-only";
import { SaxesParser } from "saxes";
import { getResolvedPDFJS } from "unpdf";
import { fromBuffer, type Entry, type ZipFile } from "yauzl";
import { AppError } from "@/lib/errors";
import type { CvSuggestions } from "@/lib/cv-profile";

const docxMime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const wordNamespaces = new Set([
  "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
  "http://purl.oclc.org/ooxml/wordprocessingml/main",
]);
const maxXmlBytes = 900_000;
const maxText = 60_000;

function fail(message: string): never {
  throw new AppError(422, message);
}

async function pdfText(bytes: Buffer) {
  const { getDocument } = await getResolvedPDFJS();
  const task = getDocument({
    data: new Uint8Array(bytes),
    stopAtErrors: true,
    verbosity: 0,
    enableXfa: false,
    useSystemFonts: false,
    useWorkerFetch: false,
    maxImageSize: 4_000_000,
  });
  try {
    const doc = await task.promise;
    if (doc.numPages > 6) fail("Choose a CV with no more than six PDF pages.");
    if ((await doc.getJSActions())?.size) fail("Choose a PDF that does not include scripts.");
    let text = "";
    for (let index = 1; index <= doc.numPages; index++) {
      const page = await doc.getPage(index);
      try {
        const content = await page.getTextContent();
        for (const item of content.items) {
          if (!("str" in item)) continue;
          text += item.str + (item.hasEOL ? "\n" : " ");
          if (text.length > maxText) fail("The PDF contains too much text.");
        }
        text += "\n";
      } finally {
        page.cleanup();
      }
    }
    return text;
  } finally {
    await task.destroy();
  }
}

function openZip(bytes: Buffer) {
  return new Promise<ZipFile>((resolve, reject) => {
    fromBuffer(bytes, { lazyEntries: true, autoClose: false, validateEntrySizes: true }, (error, zip) => {
      if (error) reject(error);
      else resolve(zip);
    });
  });
}

function wordEntry(zip: ZipFile) {
  return new Promise<Entry>((resolve, reject) => {
    let document: Entry | undefined;
    let types = false;
    let total = 0;
    zip.on("error", reject);
    zip.on("entry", (entry: Entry) => {
      const name = entry.fileName.toLowerCase();
      total += entry.uncompressedSize;
      if (total > 8_000_000 || (entry.generalPurposeBitFlag & 1) ||
          /(^|\/)(activex|embeddings)\/|vbaproject\.bin$|\.(exe|dll|js|vbs|ps1)$/i.test(name)) {
        reject(new Error("Unsupported DOCX content"));
        return;
      }
      if (name === "[content_types].xml") types = true;
      if (name === "word/document.xml") {
        if (document || entry.uncompressedSize > maxXmlBytes) {
          reject(new Error("Unexpected DOCX document"));
          return;
        }
        document = entry;
      }
      zip.readEntry();
    });
    zip.once("end", () => {
      if (types && document) resolve(document);
      else reject(new Error("DOCX document missing"));
    });
    zip.readEntry();
  });
}

async function docxText(bytes: Buffer) {
  const zip = await openZip(bytes);
  try {
    if (zip.entryCount > 150) fail("This DOCX contains too many document parts.");
    const entry = await wordEntry(zip);
    const stream = await new Promise<NodeJS.ReadableStream>((resolve, reject) => {
      zip.openReadStream(entry, (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });
    const decoder = new TextDecoder("utf-8", { fatal: true });
    const parser = new SaxesParser({ xmlns: true });
    let text = "";
    let read = 0;
    let depth = 0;
    let insideText = false;
    parser.on("doctype", () => { throw new Error("DOCX document type definition"); });
    parser.on("opentag", (tag) => {
      if (++depth > 80) throw new Error("DOCX nesting limit");
      if (!wordNamespaces.has(tag.uri)) return;
      if (tag.local === "t") insideText = true;
      if (tag.local === "tab") text += " ";
      if (tag.local === "br") text += "\n";
    });
    parser.on("text", (part) => {
      if (!insideText) return;
      text += part;
      if (text.length > maxText) throw new Error("DOCX text limit");
    });
    parser.on("closetag", (tag) => {
      depth--;
      if (!wordNamespaces.has(tag.uri)) return;
      if (tag.local === "t") insideText = false;
      if (tag.local === "p") text += "\n";
    });
    for await (const chunk of stream) {
      if (typeof chunk === "string") throw new Error("Unexpected DOCX stream format");
      read += chunk.length;
      if (read > maxXmlBytes) throw new Error("DOCX output limit");
      parser.write(decoder.decode(chunk, { stream: true }));
    }
    parser.write(decoder.decode()).close();
    return text;
  } finally {
    zip.close();
  }
}

function uniqueLabel(text: string, pattern: RegExp, valid: (value: string) => boolean) {
  const values = new Set<string>();
  for (const match of text.matchAll(pattern)) {
    const value = match[1].trim().replace(/[\t ]+/g, " ");
    if (valid(value)) values.add(value);
  }
  if (values.size === 1) return [...values][0];
}

function suggestionsFrom(text: string): CvSuggestions {
  const name = uniqueLabel(text, /^\s*(?:full name|name)\s*:\s*([^\n]+)$/gim,
    value => value.length <= 100 && /^[\p{L}\p{M}]+(?:[ .’'-][\p{L}\p{M}]+){1,7}$/u.test(value));
  const academic = (value: string) => value.length >= 2 && value.length <= 120 &&
    /\p{L}/u.test(value) && !/[@|/]{2}|@/.test(value);
  const university = uniqueLabel(text, /^\s*(?:university|institution)\s*:\s*([^\n]+)$/gim, academic);
  const degree = uniqueLabel(text, /^\s*(?:degree|programme|program)\s*:\s*([^\n]+)$/gim, academic);
  const semester = uniqueLabel(text, /^\s*(?:current semester|semester)\s*:\s*(\d{1,2})(?:st|nd|rd|th)?[\t ]*$/gim,
    value => Number(value) >= 1 && Number(value) <= 12);
  return { name, university, degree, semester };
}

export async function importCv(bytes: Buffer, contentType: string): Promise<CvSuggestions> {
  const pdf = contentType === "application/pdf" && bytes.subarray(0, 5).toString() === "%PDF-";
  const docx = contentType === docxMime && bytes.subarray(0, 4).equals(Buffer.from([80, 75, 3, 4]));
  if (!pdf && !docx) throw new AppError(415, "Choose a text-based PDF or DOCX file.");
  let text: string;
  try {
    text = (pdf ? await pdfText(bytes) : await docxText(bytes)).replaceAll("\r", "");
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error instanceof Error && error.name === "PasswordException") fail("Remove password protection from your document, or enter profile details manually.");
    fail("This document could not be read. Try a text-based PDF or DOCX without encryption or embedded files.");
  }
  if (!text.trim()) fail("No selectable text was found. Try a text-based file or enter your details manually.");
  return suggestionsFrom(text);
}
