import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getServerLocale } from "@/lib/locale.server";
import { getPublishedTextBySlug } from "@/lib/queries";
import { TextReader } from "@/components/site/TextReader";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const text = await getPublishedTextBySlug(slug);
  return { title: text?.titleKk };
}

interface ReaderPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ from?: string }>;
}

export default async function ReaderPage({ params, searchParams }: ReaderPageProps) {
  const locale = await getServerLocale();
  const { slug } = await params;
  const { from } = await searchParams;

  const text = await getPublishedTextBySlug(slug);
  if (!text) {
    notFound();
  }

  const backHref = from && from.startsWith("?") ? `/texts${from}` : "/texts";

  return (
    <div className="container" style={{ paddingBlock: "36px" }}>
      <TextReader locale={locale} text={text} backHref={backHref} />
    </div>
  );
}
