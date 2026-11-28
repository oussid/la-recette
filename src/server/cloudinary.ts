import "server-only";
import { timingSafeEqual } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { cloudinaryEnabled, env } from "@/env";
import type { ImageInput } from "@/lib/validators/common";
import { ActionError } from "@/server/actions/define-action";

export const IMAGE_FOLDERS = ["categories", "products", "deals"] as const;
export type ImageFolder = (typeof IMAGE_FOLDERS)[number];

const ROOT = "la-recette";
// Incoming transformation: originals are stored downscaled + compressed.
const INCOMING_TRANSFORMATION = "c_limit,w_1600,h_1600/q_auto:good";
const ALLOWED_FORMATS = "jpg,jpeg,png,webp,avif,heic";

if (cloudinaryEnabled) {
  cloudinary.config({
    cloud_name: env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

function assertEnabled() {
  if (!cloudinaryEnabled) throw new ActionError("L'envoi d'images n'est pas encore configuré");
}

/** Short-lived signature for a direct browser → Cloudinary upload. */
export function signUpload(folder: ImageFolder) {
  assertEnabled();
  const params = {
    timestamp: Math.round(Date.now() / 1000),
    folder: `${ROOT}/${folder}`,
    transformation: INCOMING_TRANSFORMATION,
    allowed_formats: ALLOWED_FORMATS,
  };
  const signature = cloudinary.utils.api_sign_request(params, env.CLOUDINARY_API_SECRET!);
  return {
    ...params,
    signature,
    apiKey: env.CLOUDINARY_API_KEY!,
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
  };
}

/** Proves the upload came from Cloudinary for our account and lives in the expected folder. */
function verifyUpload(image: NonNullable<ImageInput>, folder: ImageFolder) {
  assertEnabled();
  const inFolder = image.publicId.startsWith(`${ROOT}/${folder}/`);
  const expected = cloudinary.utils.api_sign_request(
    { public_id: image.publicId, version: image.version },
    env.CLOUDINARY_API_SECRET!,
  );
  const authentic =
    expected.length === image.signature.length &&
    timingSafeEqual(Buffer.from(expected), Buffer.from(image.signature));
  if (!inFolder || !authentic) throw new ActionError("Image invalide");
}

export async function deleteImage(publicId: string | null | undefined) {
  if (!publicId || !cloudinaryEnabled) return;
  try {
    await cloudinary.uploader.destroy(publicId, { invalidate: true });
  } catch (error) {
    console.error("[cloudinary] failed to delete", publicId, error);
  }
}

type ImageColumns = { imagePublicId: string | null; imageWidth: number | null; imageHeight: number | null };

/**
 * Turns an admin form's image field into DB columns (undefined = keep current),
 * plus a cleanup to run after the DB commit that removes the replaced asset.
 */
export function resolveImageChange(
  input: ImageInput,
  folder: ImageFolder,
  currentPublicId: string | null = null,
): { columns: ImageColumns | undefined; cleanup: () => Promise<void> } {
  if (input === undefined) return { columns: undefined, cleanup: async () => {} };
  if (input) verifyUpload(input, folder);
  const columns: ImageColumns = input
    ? { imagePublicId: input.publicId, imageWidth: input.width, imageHeight: input.height }
    : { imagePublicId: null, imageWidth: null, imageHeight: null };
  const replaced = currentPublicId && currentPublicId !== columns.imagePublicId ? currentPublicId : null;
  return { columns, cleanup: () => deleteImage(replaced) };
}
