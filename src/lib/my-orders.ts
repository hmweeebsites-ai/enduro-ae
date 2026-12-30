// Order tracking works only through the private link issued at checkout: the link's
// secret code is the one thing that proves the visitor placed the order. Order number,
// phone and name are guessable, so they are never accepted as proof.
export type OrderLink = { number: string; token: string };

const KEY = "enduro-my-orders";
const TOKEN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Reads the order number and secret code out of a pasted tracking link. */
export function parseTrackingLink(text: string): OrderLink | null {
  const m = text.trim().match(/\/order\/([A-Za-z0-9-]{1,30})\/?\?(?:[^#\s]*&)?t=([0-9a-fA-F-]{36})(?:[&#\s]|$)/);
  if (!m || !TOKEN.test(m[2]!)) return null;
  return { number: m[1]!.toUpperCase(), token: m[2]!.toLowerCase() };
}

/** Orders placed in this browser, newest first. Browser only. */
export function readMyOrders(): OrderLink[] {
  try {
    const list: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(list)) return [];
    return list.filter(
      (o): o is OrderLink =>
        !!o && typeof o.number === "string" && typeof o.token === "string" && TOKEN.test(o.token),
    );
  } catch {
    return [];
  }
}

export function rememberOrder(link: OrderLink) {
  try {
    const rest = readMyOrders().filter((o) => o.number !== link.number);
    window.localStorage.setItem(KEY, JSON.stringify([link, ...rest].slice(0, 10)));
  } catch {
    // Private browsing or full storage: the confirmation page still shows the link.
  }
}
