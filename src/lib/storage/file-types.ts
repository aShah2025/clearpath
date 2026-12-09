export type AllowedFile = {
  mediaType: "image/jpeg" | "image/png" | "image/webp" | "application/pdf";
  extension: string;
  maxBytes: number;
};

const MB = 1024 * 1024;
// Vercel Functions accept at most 4.5 MB, including multipart form fields.
export const MAX_UPLOAD_BYTES = 4 * MB;
export const MAX_UPLOAD_REQUEST_BYTES = Math.floor(4.25 * MB);

/** Identifies a file by its leading bytes; the browser's claimed type is not trusted. */
export function detectFileType(bytes: Uint8Array): AllowedFile | null {
  const starts = (signature: number[], offset = 0) =>
    signature.every((value, index) => bytes[offset + index] === value);

  if (starts([0xff, 0xd8, 0xff])) return { mediaType: "image/jpeg", extension: "jpg", maxBytes: MAX_UPLOAD_BYTES };
  if (starts([0x89, 0x50, 0x4e, 0x47])) return { mediaType: "image/png", extension: "png", maxBytes: MAX_UPLOAD_BYTES };
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) {
    return { mediaType: "image/webp", extension: "webp", maxBytes: MAX_UPLOAD_BYTES };
  }
  if (starts([0x25, 0x50, 0x44, 0x46])) return { mediaType: "application/pdf", extension: "pdf", maxBytes: MAX_UPLOAD_BYTES };
  return null;
}
