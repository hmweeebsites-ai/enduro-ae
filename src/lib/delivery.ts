// Delivery rules shared by checkout, the admin Shipping & Delivery screen and the server.
import type { Database } from "@/integrations/supabase/types";

type T = Database["public"]["Tables"];
export type DeliveryArea = T["delivery_areas"]["Row"];
export type DeliveryCity = T["delivery_cities"]["Row"] & { delivery_areas: DeliveryArea[] };
export type DeliveryCountry = T["delivery_countries"]["Row"] & { delivery_cities: DeliveryCity[] };

type Node = { name_en: string; is_enabled: boolean };
export type AreaLookup = Node & {
  fee: number | string;
  delivery_cities: (Node & { delivery_countries: Node | null }) | null;
};

/** The fee and place names for an area, or null when it, its city or its country is switched off. */
export function resolveDelivery(a: AreaLookup | null | undefined) {
  const city = a?.delivery_cities;
  const country = city?.delivery_countries;
  if (!a || !city || !country || !a.is_enabled || !city.is_enabled || !country.is_enabled)
    return null;
  const fee = Number(a.fee);
  if (!Number.isFinite(fee) || fee < 0) return null;
  return { fee, area: a.name_en, city: city.name_en, country: country.name_en };
}

const byOrder = <R extends { sort_order: number; created_at: string }>(rows: R[]) =>
  [...rows].sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));

/** Everything in the admin's order, switched-off rows included. */
export function sortDelivery(tree: DeliveryCountry[]): DeliveryCountry[] {
  return byOrder(tree).map((c) => ({
    ...c,
    delivery_cities: byOrder(c.delivery_cities ?? []).map((city) => ({
      ...city,
      delivery_areas: byOrder(city.delivery_areas ?? []),
    })),
  }));
}

/** What a shopper may choose: only switched-on places that lead to at least one area. */
export function deliveryOptions(tree: DeliveryCountry[]): DeliveryCountry[] {
  return sortDelivery(tree)
    .filter((c) => c.is_enabled)
    .map((c) => ({
      ...c,
      delivery_cities: c.delivery_cities
        .filter((city) => city.is_enabled)
        .map((city) => ({ ...city, delivery_areas: city.delivery_areas.filter((a) => a.is_enabled) }))
        .filter((city) => city.delivery_areas.length > 0),
    }))
    .filter((c) => c.delivery_cities.length > 0);
}

/** English name, with the Arabic name beside it when the admin entered one. */
export const placeLabel = (n: { name_en: string; name_ar: string }) =>
  n.name_ar.trim() ? `${n.name_en} — ${n.name_ar}` : n.name_en;

/** Admin fee input: 0 (free) or a positive amount with at most 2 decimals. */
export function parseFeeInput(raw: string): number | null {
  const v = raw.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(v) || Number(v) > 100000) return null;
  return Number(v);
}
