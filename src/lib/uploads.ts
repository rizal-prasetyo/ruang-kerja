import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, resolve, sep } from "node:path";
import { sanitizeSafeExtension } from "@/lib/attachments";
import { RequestError } from "@/lib/work-request";

export function getUploadDir(): string {
  return resolve(/* turbopackIgnore: true */ process.env.WORKLIST_UPLOAD_DIR ?? "data/uploads");
}

export function buildStoredFilename(originalName: string): string {
  return `${crypto.randomUUID()}${sanitizeSafeExtension(originalName)}`;
}

export function resolveUploadPath(storedName: string): string {
  const clean = basename(storedName);
  if (!clean || clean !== storedName || clean.includes("..") || clean.includes("\0")) {
    throw new RequestError("Nama berkas penyimpanan tidak valid.", 400);
  }
  const dir = getUploadDir();
  const fullPath = resolve(/* turbopackIgnore: true */ dir, clean);
  if (!fullPath.startsWith(`${dir}${sep}`)) {
    throw new RequestError("Lokasi berkas tidak valid.", 400);
  }
  return fullPath;
}

export function saveUploadedFile(storedName: string, data: Uint8Array): void {
  const dir = getUploadDir();
  mkdirSync(dir, { recursive: true });
  const target = resolveUploadPath(storedName);
  writeFileSync(target, data, { flag: "wx" });
}

export function readUploadedFile(storedName: string): Buffer | null {
  const target = resolveUploadPath(storedName);
  try {
    return readFileSync(target);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") return null;
    throw error;
  }
}

export function removeUploadedFile(storedName: string): void {
  try {
    const target = resolveUploadPath(storedName);
    unlinkSync(target);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") return;
    console.error("Failed to delete uploaded attachment file", storedName, error);
  }
}

export function removeUploadedFiles(storedNames: string[]): void {
  for (const name of storedNames) {
    if (name) removeUploadedFile(name);
  }
}
