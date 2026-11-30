import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ProductCard } from "@/components/site/ProductCard";
import { useI18n } from "@/lib/i18n";
import { FIXED_PRICE_AED } from "@/lib/pricing";
import { categoriesQuery, categoryPosition, inCategory, productsQuery, settingsQuery } from "@/lib/store";

export const Route = createFileRoute("/category/$slug")({
  loader: async ({ context, params }) => {
    const cats = await context.queryClient.ensureQueryData(categoriesQuery);
    const cat = cats.find((c) => c.slug === params.slug);
    if (!cat) throw notFound();
    return { name: cat.name_en, description: cat.description_en, image: cat.image_url };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.name} — ENDURO.AE` },
          { name: "description", content: loaderData.description || `Shop ${loaderData.name} by ENDURO.AE.` },
          { property: "og:title", content: `${loaderData.name} — ENDURO.AE` },
          ...(loaderData.image ? [{ property: "og:image", content: loaderData.image }] : []),
        ]
      : [{ title: "Category — ENDURO.AE" }, { name: "robots", content: "noindex" }],
  }),
  component: CategoryPage,
  notFoundComponent: () => (
    <div className="mx-auto max-w-7xl px-4 py-24 text-center">
      <h1 className="text-4xl uppercase">Category not found</h1>
      <Link to="/shop" className="mt-6 inline-block underline">Shop all eyewear</Link>
    </div>
  ),
  errorComponent: () => <div className="p-12 text-center">Something went wrong. Please reload.</div>,
});

function CategoryPage() {
  const { slug } = Route.useParams();
  const { pick } = useI18n();
  const { data: cats = [] } = useQuery(categoriesQuery);
  const { data: products = [], isLoading } = useQuery(productsQuery);
  const { data: s } = useQuery(settingsQuery);
  const price = Number(s?.unit_price ?? FIXED_PRICE_AED);
  const cat = cats.find((c) => c.slug === slug);
  if (!cat) return null;
  const shown = products
    .filter((p) => inCategory(p, cat.id))
    .sort((a, b) => categoryPosition(a, cat.id) - categoryPosition(b, cat.id));
  const desc = pick(cat.description_en, cat.description_ar);
  return (
    <div>
      {cat.image_url && (
        <div className="relative h-56 overflow-hidden bg-ink md:h-80">
          <img src={cat.image_url} alt="" className="h-full w-full object-cover opacity-80" />
        </div>
      )}
      <div className="mx-auto max-w-7xl px-4 py-16 md:px-8">
        <h1 className="text-5xl uppercase md:text-7xl">{pick(cat.name_en, cat.name_ar)}</h1>
        {desc && <p className="mt-4 max-w-2xl whitespace-pre-line text-muted-foreground">{desc}</p>}
        <p className="mt-3 text-sm text-muted-foreground">{shown.length} products</p>
        <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {isLoading && Array.from({ length: 4 }).map((_, i) => <div key={i} className="aspect-[4/3] animate-pulse bg-muted" />)}
          {shown.map((p) => <ProductCard key={p.id} p={p} price={price} />)}
        </div>
        {!isLoading && !shown.length && <p className="mt-6 text-muted-foreground">No products in this category yet.</p>}
      </div>
    </div>
  );
}
