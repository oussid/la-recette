import Image from "next/image";

/** Cloudinary-backed image; renders nothing without a public id. */
export function CloudImage({
  publicId,
  alt,
  width = 400,
  height = 300,
  className = "",
  sizes = "(max-width: 640px) 100vw, 400px",
  loading,
  fetchPriority,
}: {
  publicId: string | null | undefined;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  sizes?: string;
  loading?: "eager" | "lazy";
  fetchPriority?: "high" | "low" | "auto";
}) {
  if (!publicId) return null;
  return (
    <Image
      src={publicId}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      loading={loading}
      fetchPriority={fetchPriority}
      className={`object-cover ${className}`}
    />
  );
}
