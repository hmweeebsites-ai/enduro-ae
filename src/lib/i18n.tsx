import { useContext, useEffect, useState, type ReactNode } from "react";
import { I18n } from "./i18n-context";

export type Lang = "en" | "ar";

const dict = {
  nav_shop: ["Shop", "المتجر"],
  nav_about: ["About", "من نحن"],
  nav_track: ["Track order", "تتبع الطلب"],
  nav_contact: ["Contact", "تواصل معنا"],
  cart: ["Cart", "السلة"],
  hero_title: ["BORN TO RIDE.", "وُلدنا لنركب."],
  hero_sub: [
    "Performance eyewear made for riders.",
    "نظارات رياضية صُممت لعشاق الفروسية والانطلاق.",
  ],
  shop_now: ["Shop now", "تسوق الآن"],
  explore: ["Explore the collection", "استكشف المجموعة"],
  featured: ["Featured eyewear", "نظارات مختارة"],
  view_all: ["View all", "عرض الكل"],
  story_title: [
    "MORE THAN EYEWEAR. IT'S A RIDER'S ESSENTIAL.",
    "أكثر من نظارة. إنها أساسية لكل فارس.",
  ],
  story_body: [
    "ENDURO.AE is a UAE sports eyewear store made for riders — from endurance tracks to desert trails. Bold frames, clean lines, and a look that keeps up with you.",
    "إندورو متجر إماراتي للنظارات الرياضية صُمم للفرسان — من مضامير القدرة إلى دروب الصحراء. إطارات جريئة وخطوط نظيفة وإطلالة تواكبك.",
  ],
  brand_story_eyebrow: ["ENDURO.AE", "ENDURO.AE"],
  brand_story_title: ["The Rider Behind the Brand", "The Rider Behind the Brand"],
  brand_story_sub: ["Born to Ride. Built for Riders.", "Born to Ride. Built for Riders."],
  brand_story_body: [
    "ENDURO is inspired by the passion, discipline and spirit of horse riding. Created for riders who live the journey, embrace every challenge and never stop moving forward.",
    "ENDURO is inspired by the passion, discipline and spirit of horse riding. Created for riders who live the journey, embrace every challenge and never stop moving forward.",
  ],
  lifestyle_title: ["On the track", "في الميدان"],
  reviews_title: ["From our riders", "آراء فرساننا"],
  insta_title: ["Follow @enduro.ae", "تابعنا ‎@enduro.ae"],
  insta_btn: ["Open Instagram", "افتح إنستغرام"],
  per_pair: ["per pair", "للزوج"],
  add_to_cart: ["Add to cart", "أضف إلى السلة"],
  buy_now: ["Buy now", "اشترِ الآن"],
  out_of_stock: ["Out of stock", "غير متوفر"],
  quantity: ["Quantity", "الكمية"],
  variant: ["Option", "الخيار"],
  added: ["Added to cart", "أضيف إلى السلة"],
  all_eyewear: ["All eyewear", "جميع النظارات"],
  colourway: ["Colourway", "اللون"],
  cart_empty: ["Your cart is empty.", "سلتك فارغة."],
  subtotal: ["Subtotal", "المجموع الفرعي"],
  delivery: ["Delivery", "التوصيل"],
  total: ["Total", "الإجمالي"],
  checkout: ["Checkout", "إتمام الطلب"],
  remove: ["Remove", "إزالة"],
  continue_shopping: ["Continue shopping", "متابعة التسوق"],
  delivery_calc: ["Calculated at checkout", "يُحسب عند إتمام الطلب"],
  free: ["Free", "مجاني"],
  full_name: ["Full name", "الاسم الكامل"],
  mobile: ["Mobile number", "رقم الجوال"],
  email_opt: ["Email (optional)", "البريد الإلكتروني (اختياري)"],
  emirate: ["Emirate", "الإمارة"],
  area: ["Delivery area", "منطقة التوصيل"],
  country: ["Country", "الدولة"],
  city: ["Emirate / Region", "الإمارة / المنطقة"],
  delivery_loading: ["Loading delivery options…", "جارٍ تحميل خيارات التوصيل…"],
  delivery_load_failed: ["Could not load delivery options.", "تعذر تحميل خيارات التوصيل."],
  no_delivery: ["Delivery is not available right now. Please contact us.", "التوصيل غير متاح حالياً. يرجى التواصل معنا."],
  address: ["Full delivery address", "عنوان التوصيل الكامل"],
  notes_opt: ["Delivery instructions (optional)", "تعليمات التوصيل (اختياري)"],
  payment: ["Payment method", "طريقة الدفع"],
  cod: ["Cash on delivery", "الدفع عند الاستلام"],
  ziina: ["Pay online with Ziina", "الدفع الإلكتروني عبر زينة"],
  online_payment: ["Online Payment", "الدفع الإلكتروني"],
  online_payment_notice: ["Your order will be placed now without payment. We will send you the payment link via WhatsApp shortly. Please make sure your phone number is correct.", "Your order will be placed now without payment. We will send you the payment link via WhatsApp shortly. Please make sure your phone number is correct."],
  online_payment_notice_ar: ["سيتم تسجيل طلبك الآن بدون دفع، وسنرسل لك رابط الدفع عبر واتساب قريباً. يرجى التأكد من صحة رقم هاتفك.", "سيتم تسجيل طلبك الآن بدون دفع، وسنرسل لك رابط الدفع عبر واتساب قريباً. يرجى التأكد من صحة رقم هاتفك."],
  ziina_notice: [
    "After placing your order you will be taken to Ziina's secure page to pay by card. Your order is confirmed once the payment is received.",
    "بعد تأكيد الطلب سيتم تحويلك إلى صفحة زينة الآمنة للدفع بالبطاقة. يتم تأكيد طلبك بعد استلام الدفعة.",
  ],
  pay_failed: ["The payment did not go through. You can safely try again.", "لم تتم عملية الدفع. يمكنك المحاولة مرة أخرى بأمان."],
  pay_start: ["Your order is saved. Complete the payment to confirm it.", "تم حفظ طلبك. أكمل الدفع لتأكيده."],
  no_payment: [
    "No payment method is available right now. Please contact us on WhatsApp.",
    "لا توجد طريقة دفع متاحة حالياً. تواصل معنا عبر واتساب.",
  ],
  try_again: ["Try again", "حاول مرة أخرى"],
  payment_loading: ["Loading payment options…", "جارٍ تحميل طرق الدفع…"],
  payment_load_failed: ["We could not load the payment options.", "تعذّر تحميل طرق الدفع."],
  place_order: ["Place order", "تأكيد الطلب"],
  placing: ["Placing order…", "جارٍ إرسال الطلب…"],
  order_summary: ["Order summary", "ملخص الطلب"],
  delivery_details: ["Delivery details", "بيانات التوصيل"],
  thanks: ["Thank you. Your order is in.", "شكراً لك. تم استلام طلبك."],
  order_number: ["Order number", "رقم الطلب"],
  whatsapp_us: ["Message us on WhatsApp", "راسلنا على واتساب"],
  track_title: ["Track your order", "تتبع طلبك"],
  track_help: [
    "For your privacy, orders open only through the private link shown after checkout.",
    "حفاظاً على خصوصيتك، تُفتح الطلبات فقط عبر الرابط الخاص الذي يظهر بعد إتمام الطلب.",
  ],
  track_btn: ["Track", "تتبع"],
  not_found: ["No order matches these details.", "لا يوجد طلب مطابق لهذه البيانات."],
  status: ["Status", "الحالة"],
  payment_status: ["Payment", "الدفع"],
  footer_tag: [
    "Sports Sunglasses & Eyewear Store. Made for Riders.",
    "متجر نظارات شمسية ورياضية. صُمم للفرسان.",
  ],
  shipping: ["Shipping & Delivery", "الشحن والتوصيل"],
  returns: ["Returns & Exchange", "الاسترجاع والاستبدال"],
  privacy: ["Privacy Policy", "سياسة الخصوصية"],
  terms: ["Terms & Conditions", "الشروط والأحكام"],
  contact_title: ["Contact us", "تواصل معنا"],
  phone: ["Phone", "الهاتف"],
  required: ["Required", "مطلوب"],
  invalid_phone: ["Enter a valid mobile number for the selected country", "أدخل رقم جوال صحيح للدولة المختارة"],
  pay_pending: ["Waiting for payment confirmation from Ziina…", "بانتظار تأكيد الدفع من زينة…"],
  pay_now: ["Complete payment", "إتمام الدفع"],
} as const;

export type DictKey = keyof typeof dict;

export const STATUS_LABELS: Record<string, [string, string]> = {
  received: ["Pending", "قيد الانتظار"],
  confirmed: ["Confirmed", "تم التأكيد"],
  preparing: ["Preparing", "قيد التجهيز"],
  shipped: ["Shipped", "تم الشحن"],
  out_for_delivery: ["Out for Delivery", "خرج للتوصيل"],
  delivered: ["Delivered", "تم التوصيل"],
  cancelled: ["Cancelled", "ملغي"],
};
export const PAYMENT_LABELS: Record<string, [string, string]> = {
  unpaid: ["Unpaid", "غير مدفوع"],
  pending: ["Unpaid", "غير مدفوع"],
  paid: ["Paid", "مدفوع"],
  failed: ["Failed", "فشل"],
  cancelled: ["Cancelled", "ملغي"],
  refunded: ["Refunded", "مسترد"],
};
export const EMIRATE_AR: Record<string, string> = {
  "Abu Dhabi": "أبوظبي",
  Dubai: "دبي",
  Sharjah: "الشارقة",
  Ajman: "عجمان",
  "Umm Al Quwain": "أم القيوين",
  "Ras Al Khaimah": "رأس الخيمة",
  Fujairah: "الفجيرة",
};

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("enduro-lang", l);
  };
  const t = (k: DictKey) => dict[k][lang === "ar" ? 1 : 0];
  const pick = (en?: string | null, ar?: string | null) =>
    lang === "ar" ? ar || en || "" : en || ar || "";
  return <I18n.Provider value={{ lang, setLang, t, pick }}>{children}</I18n.Provider>;
}

export function useI18n() {
  const c = useContext(I18n);
  if (!c) throw new Error("useI18n outside provider");
  return c;
}
