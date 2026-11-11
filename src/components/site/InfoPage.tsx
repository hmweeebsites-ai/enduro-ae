import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { pageContent, settingsQuery, type PageKey } from "@/lib/store";

export function InfoPage({ k, title }: { k: PageKey; title: string }) {
  const { pick } = useI18n();
  const { data: s } = useQuery(settingsQuery);
  const c = pageContent(s, k);
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 md:px-8">
      <h1 className="text-5xl uppercase md:text-6xl">{title}</h1>
      <div className="mt-10 whitespace-pre-line leading-relaxed text-muted-foreground">
        {pick(c.en, c.ar)}
      </div>
    </div>
  );
}
