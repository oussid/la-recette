/**
 * Gives the sample menu photos by uploading them to Cloudinary exactly as the admin does
 * (same folder, incoming transformation and formats; Cloudinary assigns the public ID),
 * then storing the upload's ID and size on the item.
 *
 * It only fills items that have no image, so re-running it is safe and a real photo is never
 * replaced. Cloudinary fetches each photo from Pexels (free licence: https://www.pexels.com/license/).
 *
 *   pnpm db:sample-images   (reads DATABASE_URL + Cloudinary keys from the environment / .env)
 */
import { v2 as cloudinary } from "cloudinary";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { ALLOWED_FORMATS, folderPath, INCOMING_TRANSFORMATION, type ImageFolder } from "../src/server/cloudinary-params";
import { createDb } from "../src/server/db/client";
import * as s from "../src/server/db/schema";

const { DATABASE_URL, NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
if (!DATABASE_URL) throw new Error("DATABASE_URL is required");
if (!NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  throw new Error("Cloudinary credentials are required (NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET)");
}
cloudinary.config({ cloud_name: NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, api_key: CLOUDINARY_API_KEY, api_secret: CLOUDINARY_API_SECRET, secure: true });

/** Sample-menu item name → Pexels photo id (photo page: https://www.pexels.com/photo/<id>/). */
const PRODUCT_PHOTOS: Record<string, number> = {
  "Tacos Poulet": 1885578,
  "Tacos Viande Hachée": 2161638,
  "Tacos Mixte": 8478424,
  "Cheese Burger": 1556698,
  "Double Cheese": 10922931,
  "Chicken Burger": 11354334,
  Frites: 17429243,
  "Nuggets x6": 10183543,
  "Coca-Cola 33cl": 13045535,
  "Eau 50cl": 35020123,
  "Jus d'orange": 6412586,
};
const DEAL_PHOTOS: Record<string, number> = { "Menu Tacos": 14110991 };

const pexelsUrl = (id: number) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1600`;

/** Same parameters as the admin's signed browser upload (see signUpload in src/server/cloudinary.ts). */
async function upload(photoId: number, folder: ImageFolder) {
  const res = await cloudinary.uploader.upload(pexelsUrl(photoId), {
    folder: folderPath(folder),
    raw_transformation: INCOMING_TRANSFORMATION, // the SDK would read a plain `transformation` string as a named one
    allowed_formats: [...ALLOWED_FORMATS],
  });
  return { imagePublicId: res.public_id, imageWidth: res.width, imageHeight: res.height };
}

const { db, pool } = createDb(DATABASE_URL);

/** Uploads a photo for each listed item that has no image yet; returns how many it filled. */
async function fill(table: typeof s.product | typeof s.deal, folder: ImageFolder, photos: Record<string, number>) {
  const rows = await db
    .select({ id: table.id, name: table.name })
    .from(table)
    .where(and(inArray(table.name, Object.keys(photos)), isNull(table.imagePublicId)));
  for (const row of rows) {
    const image = await upload(photos[row.name], folder);
    await db.update(table).set(image).where(eq(table.id, row.id));
    console.log(`✓ ${row.name} → ${image.imagePublicId}`);
  }
  return rows.length;
}

async function main() {
  const count = (await fill(s.product, "products", PRODUCT_PHOTOS)) + (await fill(s.deal, "deals", DEAL_PHOTOS));
  console.log(count ? `✓ ${count} photo(s) uploaded. Restart web (or wait for the menu cache) to see them.` : "· every sample item already has a photo");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
