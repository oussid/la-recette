import type { ImageLoaderProps } from "next/image";

const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

/** `src` is a Cloudinary public ID → responsive WebP, auto-quality URL (f_auto served JPEG in tests). */
export default function cloudinaryLoader({ src, width, quality }: ImageLoaderProps) {
  if (src.startsWith("/") || !cloud) return src;
  const transform = ["f_webp", quality ? `q_${quality}` : "q_auto", "c_limit", `w_${width}`].join(",");
  return `https://res.cloudinary.com/${cloud}/image/upload/${transform}/${src}`;
}
