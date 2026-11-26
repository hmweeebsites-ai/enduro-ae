import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Terms & Conditions — ENDURO.AE" },
      { name: "description", content: "Terms and conditions for shopping at ENDURO.AE." },
      { property: "og:title", content: "Terms & Conditions — ENDURO.AE" },
      { property: "og:description", content: "Terms and conditions for shopping at ENDURO.AE." },
    ],
  }),
  component: Page,
});

function Page() {
  const { t } = useI18n();
  return <InfoPage k="terms" title={t("terms")} />;
}
