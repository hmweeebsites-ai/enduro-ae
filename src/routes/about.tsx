import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "About ENDURO — ENDURO.AE" },
      {
        name: "description",
        content: "About ENDURO.AE, the UAE sports eyewear store made for riders.",
      },
      { property: "og:title", content: "About ENDURO — ENDURO.AE" },
      {
        property: "og:description",
        content: "About ENDURO.AE, the UAE sports eyewear store made for riders.",
      },
    ],
  }),
  component: Page,
});

function Page() {
  const { t } = useI18n();
  return <InfoPage k="about" title={t("nav_about")} />;
}
