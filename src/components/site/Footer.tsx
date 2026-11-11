import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Instagram } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { settingsQuery } from "@/lib/store";

export function Footer() {
  const { t } = useI18n();
  const { data: s } = useQuery(settingsQuery);
  return (
    <footer className="bg-ink text-ink-foreground">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:grid-cols-4 md:px-8">
        <div className="md:col-span-2">
          <div className="font-display text-4xl" dir="ltr">
            ENDURO<span className="text-sand">.AE</span>
          </div>
          <p className="mt-2 font-display text-xl text-sand">BORN TO RIDE</p>
          <p className="mt-4 max-w-sm text-sm opacity-70">{t("footer_tag")}</p>
          <a
            href={s?.instagram_url || "https://www.instagram.com/enduro.aee/"}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center gap-2 text-sm opacity-80 hover:opacity-100"
          >
            <Instagram className="h-4 w-4" /> @enduro.aee
          </a>
        </div>
        <div className="flex flex-col gap-3 text-sm opacity-80">
          <Link to="/shop">{t("nav_shop")}</Link>
          <Link to="/about">{t("nav_about")}</Link>
          <Link to="/track">{t("nav_track")}</Link>
          <Link to="/contact">{t("nav_contact")}</Link>
        </div>
        <div className="flex flex-col gap-3 text-sm opacity-80">
          <Link to="/shipping">{t("shipping")}</Link>
          <Link to="/returns">{t("returns")}</Link>
          <Link to="/privacy">{t("privacy")}</Link>
          <Link to="/terms">{t("terms")}</Link>
        </div>
      </div>
      <div className="border-t border-sidebar-border py-6 text-center text-xs opacity-50">
        © {new Date().getFullYear()} ENDURO.AE
      </div>
    </footer>
  );
}
