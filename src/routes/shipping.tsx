import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/shipping")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Shipping & Delivery — ENDURO.AE" },
      { name: "description", content: "ENDURO.AE delivery information across the UAE." },
      { property: "og:title", content: "Shipping & Delivery — ENDURO.AE" },
      { property: "og:description", content: "ENDURO.AE delivery information across the UAE." },
    ],
  }),
  component: Page,
});

function Page() {
  const { t } = useI18n();
  return <InfoPage k="shipping" title={t("shipping")} />;
}
