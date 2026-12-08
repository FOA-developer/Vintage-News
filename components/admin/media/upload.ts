"use client";

import { registerMedia, signUpload } from "@/lib/media/actions";
import type { MediaItem } from "@/lib/posts/types";

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
const RESIZABLE = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

/**
 * Shrink big phone photos before upload (max 2400px, JPEG 85%) to save mobile data.
 * Falls back to the original file if the browser can't decode it.
 */
export async function resizeImage(file: File, maxDim = 2400, quality = 0.85): Promise<Blob> {
  if (!RESIZABLE.includes(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1_500_000) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const type = file.type === "image/png" ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

type CloudinaryResponse = {
  public_id: string;
  version: number;
  signature: string;
  secure_url: string;
  width?: number;
  height?: number;
  error?: { message: string };
};

/** Upload an image straight to Cloudinary (signed by our server), then record it in the Media library. */
export async function uploadImage(file: File, alt: string, onProgress?: (percent: number) => void): Promise<MediaItem> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("That image is too large (20 MB maximum).");

  const blob = await resizeImage(file);
  const sig = await signUpload();
  if (!sig.ok) throw new Error(sig.error);

  const form = new FormData();
  form.append("file", blob, file.name);
  form.append("api_key", sig.apiKey);
  form.append("timestamp", String(sig.timestamp));
  form.append("folder", sig.folder);
  form.append("signature", sig.signature);

  const res = await new Promise<CloudinaryResponse>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      try {
        resolve(JSON.parse(xhr.responseText) as CloudinaryResponse);
      } catch {
        reject(new Error("Upload failed. Please try again."));
      }
    };
    xhr.onerror = () => reject(new Error("Upload failed. Check your internet connection and try again."));
    xhr.send(form);
  });
  if (res.error || !res.public_id) throw new Error(res.error?.message ?? "Upload failed.");

  const reg = await registerMedia({
    publicId: res.public_id,
    version: res.version,
    signature: res.signature,
    secureUrl: res.secure_url,
    width: res.width,
    height: res.height,
    alt,
  });
  if (!reg.ok) throw new Error(reg.error);
  return reg.media;
}
