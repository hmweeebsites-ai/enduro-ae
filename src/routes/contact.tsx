import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Instagram, Mail, MessageCircle, Phone } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { settingsQuery, waLink } from "@/lib/store";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Contact ENDURO.AE" },
      { name: "description", content: "Reach ENDURO.AE on WhatsApp, phone or Instagram." },
      { property: "og:title", content: "Contact ENDURO.AE" },
      { property: "og:description", content: "Reach ENDURO.AE on WhatsApp, phone or Instagram." },
    ],
  }),
  component: Contact,
});

function Contact() {
  const { t } = useI18n();
  const { data: s } = useQuery(settingsQuery);
  const rows = [
    s?.whatsapp_number && {
      icon: MessageCircle,
      label: "WhatsApp",
      value: s.whatsapp_number,
      href: waLink(s.whatsapp_number, "Hi ENDURO.AE"),
    },
    s?.contact_phone && {
      icon: Phone,
      label: t("phone"),
      value: s.contact_phone,
      href: `tel:${s.contact_phone}`,
    },
    s?.contact_email && {
      icon: Mail,
      label: "Email",
      value: s.contact_email,
      href: `mailto:${s.contact_email}`,
    },
    {
      icon: Instagram,
      label: "Instagram",
      value: "@enduro.aee",
      href: s?.instagram_url || "https://www.instagram.com/enduro.aee/",
    },
  ].filter(Boolean) as { icon: typeof Phone; label: string; value: string; href: string }[];
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 md:px-8">
      <h1 className="text-5xl uppercase md:text-6xl">{t("contact_title")}</h1>
      <div className="mt-12 grid gap-4">
        {rows.map((r) => (
          <a
            key={r.label}
            href={r.href}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-5 border border-border p-6 transition-colors hover:bg-secondary"
          >
            <r.icon className="h-6 w-6" />
            <div>
              <p className="eyebrow text-muted-foreground">{r.label}</p>
              <p className="mt-1 text-lg font-semibold" dir="ltr">
                {r.value}
              </p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
