<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Select product card photos per product record using productCardPhotos, excluding audited promotional composites and deduplicating only within each card; reserve displayed originals separately for homepage gallery deduplication so cards never lose their assigned image.
- Mount the session-gated intro in the public root shell, not the home page, so direct entry to any public page shows it once.
- The hero lens demo loops a crossfade between the clear cutout and a lens-only tinted derivative aligned to the same frame; only lens tint may differ, and original photo assets are retained.
- Order totals are computed only in `placeOrder` server fn from DB settings; never trust client prices.
- Reserve product stock only in the `create_order_with_stock` transaction; the order-status trigger restores stock exactly once using `inventory_reserved`, preventing races and overselling.
- Orders/order_items are admin-only via RLS; customers read an order only with its `access_token` (the private `/order/$number?t=` link, parsed by `src/lib/my-orders.ts`); never add a lookup by order number, phone or name, because none of them proves ownership.
- Ziina marks paid only after re-fetching the payment intent from Ziina (webhook HMAC-verified); needs ZIINA_API_KEY and ZIINA_WEBHOOK_SECRET.
- Checkout never needs a payment gateway: it offers `cod` and the manual `online` method (payment link sent over WhatsApp) and never redirects to pay, because the owner wants every order submitted unpaid; Ziina code stays only for existing `ziina` orders. Automatic `ziina` payment updates require verified Ziina status; admins may manually confirm any order as Paid only after explicitly confirming receipt.
- Product media lives in private `product-media` bucket (public buckets blocked) with long-lived signed URLs stored in product_images.
- Hidden products/categories never store a signed link: they store a private `/object/authenticated/` reference (`src/lib/media-links.ts`), admin screens render media through `AdminMedia` (session download), files are moved to a new path before hiding, and DB triggers reject signed links on hidden rows — so access always re-checks the admin role.
- Admin = `user_roles` admin row; admin rows are granted only via backend; login checks has_role.
- UI strings live in `src/lib/i18n.tsx`; RTL set on <html> from language.
- Keep the language context in a separate non-component module so dictionary/provider hot updates do not disconnect mounted consumers.
- Keep the cart context in `cart-context.ts` (non-component module) for the same hot-update reason.
- Categories live in `categories` + `product_categories` (many-to-many); storefront nav, homepage tiles/filters and `/category/$slug` all read them dynamically — never hardcode category names.
- Product order inside a category is `product_categories.sort_order`; the product editor diffs category links (never delete-all/reinsert) so positions survive edits.
- Order payment status is written only by server code (`setOrderPaymentStatus` re-checks the admin role and records `payment_status_updated_by`, or verified Ziina updates); a DB trigger rejects browser-session writes to payment fields, so never update them with the browser client.
- Order/payment server logic lives in `src/lib/orders.server.ts`; server functions and `/api/public/store/$action` both call it, and the UI calls only `src/lib/store-api.ts`, which uses the public endpoints when the host has no private key (the separate Cloudflare copy) — so secrets stay on the Lovable-hosted server and rules are never duplicated.
- A server counts as Lovable-hosted only when `SUPABASE_SERVICE_ROLE_KEY` is a genuine private key (`src/lib/backend-mode.ts`); a missing or public key means remote mode, because a copy with the public key in that variable reads settings but cannot save orders.
- Delivery fees come from `delivery_countries` → `delivery_cities` → `delivery_areas`; `createOrder` resolves the fee and place names from `areaId` via `resolveDelivery` (`src/lib/delivery.ts`), and `store_settings.delivery_fees` is read only for older site copies that send no `areaId`, so the browser never sets a fee.
