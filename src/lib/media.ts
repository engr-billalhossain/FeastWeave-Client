import { z } from "zod";
import { dashboardRequest } from "./dashboard-account";

const formats = ["image/jpeg", "image/png", "image/webp"];
export const imageAccept = formats.join(",");
export type ImagePurpose = "avatar" | "package" | "item" | "category" | "business";
export class ImageUploadError extends Error {}

export function imageError(file: File) {
  if (!formats.includes(file.type)) return "Choose a JPEG, PNG or WebP image.";
  if (!file.size || file.size > 10 * 1024 * 1024) return "Choose a nonempty image up to 10 MB.";
}

const uploadResponse = z.object({
  data: z.object({ id: z.string().min(1), url: z.url({ protocol: /^https$/ }) }),
});

export async function uploadImage(file: File, purpose: ImagePurpose, signal?: AbortSignal) {
  const problem = imageError(file);
  if (problem) throw new ImageUploadError(problem);
  const body = new FormData();
  body.set("file", file);
  body.set("purpose", purpose);
  const result = await dashboardRequest("/media", { method: "POST", body, signal }).catch(() => {
    throw new ImageUploadError("Upload interrupted. Check your connection and try again.");
  });
  if (result.status !== "response") {
    throw new ImageUploadError("Sign in with an active account to upload a photo.");
  }
  const { response } = result;
  if (response.status === 413) throw new ImageUploadError("Choose a nonempty image up to 10 MB.");
  if (response.status === 422)
    throw new ImageUploadError("Choose a valid, still JPEG, PNG or WebP image.");
  if (response.status === 429)
    throw new ImageUploadError("Wait a minute before uploading more photos.");
  if (response.status === 503)
    throw new ImageUploadError("Photo uploads are temporarily unavailable.");
  const parsed = uploadResponse.safeParse(
    response.ok ? await response.json().catch(() => null) : null,
  );
  if (!parsed.success) throw new ImageUploadError("Couldn’t upload that image. Please try again.");
  return parsed.data.data;
}
