import { notFound } from "next/navigation";

/** Always a 404, so there is no navigation to make instant: skip that validation. */
export const instant = false;

/** Any URL no route matches, inside a locale: the localized not-found page, in the site's layout. */
export default function Missing() {
  notFound();
}
