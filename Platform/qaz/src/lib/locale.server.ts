import { cookies } from "next/headers";
import { LOCALE_COOKIE_NAME, type Locale } from "./i18n";

export async function getServerLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const value = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  return value === "ru" ? "ru" : "kk";
}
