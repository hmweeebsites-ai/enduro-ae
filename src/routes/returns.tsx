import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/returns")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Returns & Exchange — ENDURO.AE" },
      { name: "description", content: "ENDURO.AE return and exchange policy." },
      { property: "og:title", content: "Returns & Exchange — ENDURO.AE" },
      { property: "og:description", content: "ENDURO.AE return and exchange policy." },
    ],
  }),
  component: Page,
});

function Page() {
  const { t } = useI18n();
  return <InfoPage k="returns" title={t("returns")} />;
}
