import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Privacy Policy — ENDURO.AE" },
      { name: "description", content: "How ENDURO.AE handles your personal information." },
      { property: "og:title", content: "Privacy Policy — ENDURO.AE" },
      { property: "og:description", content: "How ENDURO.AE handles your personal information." },
    ],
  }),
  component: Page,
});

function Page() {
  const { t } = useI18n();
  return <InfoPage k="privacy" title={t("privacy")} />;
}
