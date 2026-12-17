import type { Metadata } from "next";
import { getServerLocale } from "@/lib/locale.server";
import { PAGE_TITLES } from "@/lib/i18n";
import { listPublishedTexts } from "@/lib/queries";
import type { DeviceType, Genre } from "@/db/schema";
import { TextCollection } from "@/components/site/TextCollection";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return { title: PAGE_TITLES.texts[locale] };
}

interface TextsPageProps {
  searchParams: Promise<{
    q?: string;
    genre?: string;
    device?: string;
    theme?: string;
  }>;
}

const VALID_GENRES: Genre[] = ["artistic", "publicistic", "educational"];
const VALID_DEVICES: DeviceType[] = ["metaphor", "epithet", "repetition", "rhetorical_question"];

export default async function TextsPage({ searchParams }: TextsPageProps) {
  const locale = await getServerLocale();
  const params = await searchParams;

  const q = params.q?.trim() || "";
  const genre = VALID_GENRES.includes(params.genre as Genre)
    ? (params.genre as Genre)
    : undefined;
  const device = VALID_DEVICES.includes(params.device as DeviceType)
    ? (params.device as DeviceType)
    : undefined;
  const theme = params.theme === "library_opening" ? "library_opening" : undefined;

  const items = await listPublishedTexts({ q, genre, device, theme });

  return (
    <div className="container" style={{ paddingBlock: "40px" }}>
      <TextCollection
        locale={locale}
        items={items}
        initialQuery={q}
        initialGenre={genre ?? ""}
        initialDevice={device ?? ""}
        initialTheme={theme ?? ""}
      />
    </div>
  );
}
