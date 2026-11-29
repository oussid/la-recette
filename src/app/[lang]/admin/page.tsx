import { getLocale, localizedRedirect } from "@/i18n/server";

export default async function AdminHome() {
  return localizedRedirect("/admin/orders", await getLocale());
}
