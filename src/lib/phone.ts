/** Checkout phone countries: GCC + Libya. Mobile rules per country (national digits, no trunk 0). */
export type PhoneCountry = {
  iso: string;
  flag: string;
  dial: string;
  name_en: string;
  name_ar: string;
  pattern: RegExp;
  groups: number[];
  example: string;
};

export const PHONE_COUNTRIES: PhoneCountry[] = [
  { iso: "AE", flag: "🇦🇪", dial: "971", name_en: "United Arab Emirates", name_ar: "الإمارات", pattern: /^5\d{8}$/, groups: [2, 3, 4], example: "50 123 4567" },
  { iso: "SA", flag: "🇸🇦", dial: "966", name_en: "Saudi Arabia", name_ar: "السعودية", pattern: /^5\d{8}$/, groups: [2, 3, 4], example: "51 234 5678" },
  { iso: "KW", flag: "🇰🇼", dial: "965", name_en: "Kuwait", name_ar: "الكويت", pattern: /^[569]\d{7}$/, groups: [4, 4], example: "5000 1234" },
  { iso: "QA", flag: "🇶🇦", dial: "974", name_en: "Qatar", name_ar: "قطر", pattern: /^[3567]\d{7}$/, groups: [4, 4], example: "3312 3456" },
  { iso: "BH", flag: "🇧🇭", dial: "973", name_en: "Bahrain", name_ar: "البحرين", pattern: /^(3\d|66)\d{6}$/, groups: [4, 4], example: "3600 1234" },
  { iso: "OM", flag: "🇴🇲", dial: "968", name_en: "Oman", name_ar: "عُمان", pattern: /^[79]\d{7}$/, groups: [4, 4], example: "9212 3456" },
  { iso: "LY", flag: "🇱🇾", dial: "218", name_en: "Libya", name_ar: "ليبيا", pattern: /^9[1-6]\d{7}$/, groups: [2, 3, 4], example: "91 234 5678" },
];

export const countryByIso = (iso: string) => PHONE_COUNTRIES.find((c) => c.iso === iso) ?? PHONE_COUNTRIES[0]!;

/** Digits of the national number, without a leading trunk 0. */
export function nationalDigits(raw: string) {
  return raw.replace(/\D/g, "").replace(/^0+/, "");
}

export function formatNational(c: PhoneCountry, raw: string) {
  const d = nationalDigits(raw).slice(0, c.groups.reduce((a, b) => a + b, 0));
  const out: string[] = [];
  let i = 0;
  for (const g of c.groups) {
    if (i >= d.length) break;
    out.push(d.slice(i, i + g));
    i += g;
  }
  return out.join(" ");
}

export function isValidNational(c: PhoneCountry, raw: string) {
  return c.pattern.test(nationalDigits(raw));
}

/** International display form, e.g. "+966 51 234 5678". */
export function toInternational(c: PhoneCountry, raw: string) {
  return `+${c.dial} ${formatNational(c, raw)}`;
}

/** Server-side check of a submitted number: international form of a supported country, or a local UAE number. */
export function parseSupportedPhone(raw: string): { country: PhoneCountry; national: string } | null {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  const intl = raw.trim().startsWith("+") || raw.trim().startsWith("00");
  if (intl) {
    const c = PHONE_COUNTRIES.find((x) => d.startsWith(x.dial));
    if (!c) return null;
    const n = d.slice(c.dial.length).replace(/^0+/, "");
    return c.pattern.test(n) ? { country: c, national: n } : null;
  }
  const uae = PHONE_COUNTRIES[0]!;
  const n = (d.startsWith("971") ? d.slice(3) : d).replace(/^0+/, "");
  return uae.pattern.test(n) ? { country: uae, national: n } : null;
}
