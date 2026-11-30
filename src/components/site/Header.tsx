import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Menu, ShoppingBag, X } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/lib/cart";
import { useI18n } from "@/lib/i18n";
import { categoriesQuery, settingsQuery } from "@/lib/store";

export function Header() {
  const { t, pick } = useI18n();
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const { data: s } = useQuery(settingsQuery);
  const { data: cats = [] } = useQuery(categoriesQuery);
  const ann = pick(s?.announcement_en, s?.announcement_ar);
  const links = [
    { to: "/shop", label: t("nav_shop") },
    { to: "/about", label: t("nav_about") },
    { to: "/track", label: t("nav_track") },
    { to: "/contact", label: t("nav_contact") },
  ] as const;
  return (
    <header className="sticky top-0 z-40">
      {ann && (
        <div className="bg-accent py-2 text-center text-xs font-semibold tracking-wide text-accent-foreground">
          {ann}
        </div>
      )}
      <div className="border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-8">
          <button className="md:hidden" aria-label="Menu" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
          <Link to="/" className="font-display text-2xl tracking-wider" dir="ltr">
            ENDURO<span className="text-sand">.AE</span>
          </Link>
          <nav className="hidden gap-8 md:flex">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="eyebrow text-muted-foreground transition-colors hover:text-foreground"
                activeProps={{ className: "text-foreground" }}
              >
                {l.label}
              </Link>
            ))}
            {cats.map((c) => (
              <Link
                key={c.id}
                to="/category/$slug"
                params={{ slug: c.slug }}
                className="eyebrow text-muted-foreground transition-colors hover:text-foreground"
                activeProps={{ className: "text-foreground" }}
              >
                {pick(c.name_en, c.name_ar)}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-4">
            <Link to="/cart" className="relative" aria-label={t("cart")}>
              <ShoppingBag className="h-5 w-5" />
              {count > 0 && (
                <span className="absolute -end-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                  {count}
                </span>
              )}
            </Link>
          </div>
        </div>
        {open && (
          <nav className="flex flex-col gap-1 border-t border-border px-4 py-4 md:hidden">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className="py-3 font-display text-2xl"
              >
                {l.label}
              </Link>
            ))}
            {cats.map((c) => (
              <Link
                key={c.id}
                to="/category/$slug"
                params={{ slug: c.slug }}
                onClick={() => setOpen(false)}
                className="py-3 font-display text-2xl"
              >
                {pick(c.name_en, c.name_ar)}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
