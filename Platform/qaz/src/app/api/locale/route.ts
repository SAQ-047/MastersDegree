import { NextResponse } from "next/server";
import { LOCALE_COOKIE_NAME } from "@/lib/i18n";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { locale?: string };
    const locale = body.locale === "ru" ? "ru" : "kk";
    const response = NextResponse.json({ ok: true, locale });
    response.cookies.set(LOCALE_COOKIE_NAME, locale, {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
