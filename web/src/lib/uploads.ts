import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { UserError } from "@/lib/errors";
import { putFile } from "@/lib/storage";

export type UploadKind = "menu" | "qris" | "bukti";
export type StoredFile = { key: string; type: string; name: string };

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const MAX_PDF_BYTES = 5 * 1024 * 1024;

export async function storeUpload(file: File, kind: UploadKind): Promise<StoredFile> {
  const allowPdf = kind === "bukti";
  const id = randomUUID();

  if (file.type.startsWith("image/")) {
    if (file.size > MAX_IMAGE_BYTES) throw new UserError("Gambar terlalu besar (maksimal 12 MB).");
    let jpeg: Buffer;
    try {
      // rotate() applies the phone's EXIF orientation; flatten() keeps transparent QRIS PNGs scannable on white.
      jpeg = await sharp(Buffer.from(await file.arrayBuffer()))
        .rotate()
        .flatten({ background: "#ffffff" })
        .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 80 })
        .toBuffer();
    } catch {
      throw new UserError("Gambar tidak bisa dibuka. Coba foto lain berformat JPG atau PNG.");
    }
    const key = `${kind}/${id}.jpg`;
    await putFile(key, jpeg, "image/jpeg");
    return { key, type: "image/jpeg", name: file.name || `${kind}.jpg` };
  }

  if (allowPdf && file.type === "application/pdf") {
    if (file.size > MAX_PDF_BYTES) throw new UserError("PDF terlalu besar (maksimal 5 MB). Kirim tangkapan layar sebagai gambar.");
    const key = `${kind}/${id}.pdf`;
    await putFile(key, Buffer.from(await file.arrayBuffer()), "application/pdf");
    return { key, type: "application/pdf", name: file.name || "bukti.pdf" };
  }

  throw new UserError(allowPdf ? "Format belum didukung. Pakai foto (JPG/PNG) atau PDF." : "Format belum didukung. Pakai foto JPG atau PNG.");
}
