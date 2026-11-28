/**
 * Cloudinary upload settings shared by admin uploads (signed, from the browser) and scripts,
 * so every asset lands in the same folders with the same incoming transformation.
 * Constants only, deliberately free of `server-only` so tsx scripts can import it.
 */
export const IMAGE_FOLDERS = ["categories", "products", "deals"] as const;
export type ImageFolder = (typeof IMAGE_FOLDERS)[number];

export const folderPath = (folder: ImageFolder) => `la-recette/${folder}`;

/** Incoming transformation: originals are stored downscaled + compressed. */
export const INCOMING_TRANSFORMATION = "c_limit,w_1600,h_1600/q_auto:good";
export const ALLOWED_FORMATS = ["jpg", "jpeg", "png", "webp", "avif", "heic"] as const;
