import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { sortDelivery, type DeliveryCountry } from "./delivery";

export type Product = Database["public"]["Tables"]["products"]["Row"] & {
  product_images: Database["public"]["Tables"]["product_images"]["Row"][];
  product_variants: Database["public"]["Tables"]["product_variants"]["Row"][];
  product_categories?: { category_id: string; sort_order?: number }[];
};
export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type Settings = Database["public"]["Tables"]["store_settings"]["Row"];
export type PageKey = "about" | "shipping" | "returns" | "privacy" | "terms";

const sel = "*, product_images(*), product_variants(*), product_categories(category_id, sort_order)";
const sortMedia = (p: Product) => ({
  ...p,
  product_images: [...p.product_images].sort((a, b) => a.sort_order - b.sort_order),
  product_variants: [...p.product_variants].sort((a, b) => a.sort_order - b.sort_order),
});

export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("products")
      .select(sel)
      .eq("is_published", true)
      .order("sort_order");
    if (error) throw error;
    return (data as Product[]).map(sortMedia);
  },
});
export const productQuery = (slug: string) =>
  queryOptions({
    queryKey: ["product", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(sel)
        .eq("slug", slug)
        .eq("is_published", true)
        .maybeSingle();
      if (error) throw error;
      return data ? sortMedia(data as Product) : null;
    },
  });
// Storefront: RLS returns only visible categories to shoppers.
export const categoriesQuery = queryOptions({
  queryKey: ["categories", "public"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .eq("is_visible", true)
      .order("sort_order")
      .order("created_at");
    if (error) throw error;
    return data as Category[];
  },
});
export const adminCategoriesQuery = queryOptions({
  queryKey: ["categories", "admin"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("categories")
      .select("*, product_categories(product_id)")
      .order("sort_order")
      .order("created_at");
    if (error) throw error;
    return data as (Category & { product_categories: { product_id: string }[] })[];
  },
});
/** Position of a product inside a category (admin-defined order). */
export const categoryPosition = (p: Product, categoryId: string) =>
  (p.product_categories ?? []).find((c) => c.category_id === categoryId)?.sort_order ?? 0;
export const inCategory = (p: Product, categoryId: string) =>
  (p.product_categories ?? []).some((c) => c.category_id === categoryId);
export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: async () => {
    const { data, error } = await supabase.from("store_settings").select("*").eq("id", 1).single();
    if (error) throw error;
    return data as Settings;
  },
});
// Countries, cities and delivery areas. Shoppers receive only switched-on rows (RLS).
export const deliveryQuery = queryOptions({
  queryKey: ["delivery"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("delivery_countries")
      .select("*, delivery_cities(*, delivery_areas(*))");
    if (error) throw error;
    return sortDelivery(data as DeliveryCountry[]);
  },
});
export const reviewsQuery = queryOptions({
  queryKey: ["reviews"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("customer_reviews")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export function firstImage(p: Product) {
  return p.product_images.find((m) => m.kind === "image")?.url;
}
export function waLink(num: string, text: string) {
  const n = num.replace(/\D/g, "");
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : "";
}

const A = "/__l5e/assets-v1/";
export const LIFESTYLE = [
  A + "7563acfa-bd17-4385-ab4e-991e5cb913c6/enduro-20.jpg",
  A + "0fbebc3c-d830-49e7-a394-91b2f2b04286/enduro-21.jpg",
  A + "be1cc856-6bcd-41b0-8deb-7b25ca79ef23/enduro-22.jpg",
  A + "ae0f0239-501f-418e-ac8f-a3f95be681f8/enduro-23.jpg",
];
export const HERO_IMG = A + "db521c2e-009d-4a44-bcb5-efc89a0cad88/enduro-00.jpg";
export const PHOTOCHROMIC_IMG = A + "cdf1e2ab-eb12-4ff0-8ca3-d8a8257917c7/enduro-07.jpg";

export const DEFAULT_PAGES: Record<PageKey, { en: string; ar: string }> = {
  about: {
    en: "ENDURO.AE is a UAE-based sports eyewear store made for riders. Born to ride.\n\n[Owner: add your brand story here from the admin dashboard.]",
    ar: "إندورو متجر إماراتي للنظارات الرياضية صُمم للفرسان.\n\n[المالك: أضف قصة علامتك من لوحة التحكم.]",
  },
  shipping: {
    en: "[Policy to be confirmed by ENDURO.AE]\n\nDelivery areas, fees and times will be published here once confirmed.",
    ar: "[السياسة قيد التأكيد من إندورو]\n\nسيتم نشر مناطق ورسوم ومدة التوصيل هنا بعد التأكيد.",
  },
  returns: {
    en: "[Policy to be confirmed by ENDURO.AE]\n\nReturn and exchange conditions will be published here once confirmed.",
    ar: "[السياسة قيد التأكيد من إندورو]\n\nستُنشر شروط الاسترجاع والاستبدال هنا بعد التأكيد.",
  },
  privacy: {
    en: "[Policy to be confirmed by ENDURO.AE]\n\nWe only use the details you provide at checkout to process and deliver your order.",
    ar: "[السياسة قيد التأكيد من إندورو]\n\nنستخدم البيانات التي تقدمها فقط لمعالجة طلبك وتوصيله.",
  },
  terms: { en: "[Terms to be confirmed by ENDURO.AE]", ar: "[الشروط قيد التأكيد من إندورو]" },
};
export function pageContent(s: Settings | undefined, k: PageKey) {
  const p = (s?.pages as Record<string, { en?: string; ar?: string }> | null)?.[k];
  return { en: p?.en || DEFAULT_PAGES[k].en, ar: p?.ar || DEFAULT_PAGES[k].ar };
}
