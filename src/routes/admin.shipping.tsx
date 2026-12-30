import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, Plus, Trash2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { parseFeeInput } from "@/lib/delivery";
import { deliveryQuery } from "@/lib/store";

export const Route = createFileRoute("/admin/shipping")({ component: ShippingPage });

type Table = "delivery_countries" | "delivery_cities" | "delivery_areas";
type Kind = "Country" | "City" | "Area";
type Row = { id: string; name_en: string; name_ar: string; is_enabled: boolean; fee?: number };
const TABLE: Record<Kind, Table> = {
  Country: "delivery_countries",
  City: "delivery_cities",
  Area: "delivery_areas",
};
// The three tables share these columns, so one typed handle serves all of them.
const tbl = (k: Kind) => supabase.from(TABLE[k] as "delivery_areas");

function useRun() {
  const qc = useQueryClient();
  return async (work: PromiseLike<{ error: { message: string } | null }>, ok: string) => {
    const { error } = await work;
    if (error) {
      toast.error(`Could not save: ${error.message}`);
      return false;
    }
    toast.success(ok);
    await qc.invalidateQueries({ queryKey: ["delivery"] });
    return true;
  };
}

function names(en: string, fee: string | null) {
  if (en.trim().length < 2) return "Enter a name in English (at least 2 letters)";
  if (fee !== null && parseFeeInput(fee) === null)
    return "Enter a delivery fee of 0 or more (0 = free delivery)";
  return null;
}

function EditRow({ kind, row, warn }: { kind: Kind; row: Row; warn: string }) {
  const run = useRun();
  const hasFee = kind === "Area";
  const [en, setEn] = useState(row.name_en);
  const [ar, setAr] = useState(row.name_ar);
  const [fee, setFee] = useState(String(Number(row.fee ?? 0)));
  // Follow each saved value on its own, so saving one field never wipes another being typed.
  useEffect(() => setEn(row.name_en), [row.name_en]);
  useEffect(() => setAr(row.name_ar), [row.name_ar]);
  useEffect(() => setFee(String(Number(row.fee ?? 0))), [row.fee]);
  const dirty =
    en !== row.name_en || ar !== row.name_ar || (hasFee && parseFeeInput(fee) !== Number(row.fee));
  const save = async () => {
    const problem = names(en, hasFee ? fee : null);
    if (problem) return void toast.error(problem);
    await run(
      tbl(kind)
        .update({
          name_en: en.trim(),
          name_ar: ar.trim(),
          ...(hasFee ? { fee: parseFeeInput(fee) ?? 0 } : {}),
        })
        .eq("id", row.id),
      `${kind} saved`,
    );
  };
  return (
    <div
      role="group"
      aria-label={`${kind}: ${row.name_en}`}
      className={`grid items-center gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] ${row.is_enabled ? "" : "opacity-60"}`}
    >
      <Input aria-label={`${kind} name (English)`} value={en} onChange={(e) => setEn(e.target.value)} maxLength={80} />
      <Input
        aria-label={`${kind} name (Arabic)`}
        dir="rtl"
        placeholder="الاسم بالعربية"
        value={ar}
        onChange={(e) => setAr(e.target.value)}
        maxLength={80}
      />
      <div className="flex flex-wrap items-center gap-2">
        {hasFee && (
          <label className="flex items-center gap-1 text-xs text-muted-foreground">
            AED
            <Input
              aria-label="Delivery fee (AED)"
              inputMode="decimal"
              className="w-20"
              value={fee}
              onChange={(e) => setFee(e.target.value)}
            />
          </label>
        )}
        <Switch
          aria-label={`${kind} enabled`}
          checked={row.is_enabled}
          onCheckedChange={(v) =>
            void run(
              tbl(kind).update({ is_enabled: v }).eq("id", row.id),
              `${row.name_en} ${v ? "enabled" : "disabled"}`,
            )
          }
        />
        <Button size="sm" disabled={!dirty} onClick={() => void save()}>
          Save
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label={`Delete ${kind.toLowerCase()}`}
          onClick={() => {
            if (window.confirm(`Delete ${row.name_en}? ${warn}`))
              void run(tbl(kind).delete().eq("id", row.id), `${row.name_en} deleted`);
          }}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function AddRow({ kind, parent, next }: { kind: Kind; parent: Record<string, string>; next: number }) {
  const run = useRun();
  const hasFee = kind === "Area";
  const [en, setEn] = useState("");
  const [ar, setAr] = useState("");
  const [fee, setFee] = useState("0");
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = names(en, hasFee ? fee : null);
    if (problem) return void toast.error(problem);
    const row = {
      ...parent,
      name_en: en.trim(),
      name_ar: ar.trim(),
      sort_order: next,
      ...(hasFee ? { fee: parseFeeInput(fee) ?? 0 } : {}),
    };
    if (await run(tbl(kind).insert(row as never), `${kind} added`)) {
      setEn("");
      setAr("");
      setFee("0");
    }
  };
  return (
    <form
      onSubmit={add}
      aria-label={`Add ${kind.toLowerCase()}`}
      className="grid items-center gap-2 border border-dashed border-border p-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
    >
      <Input
        aria-label={`New ${kind.toLowerCase()} name (English)`}
        placeholder={`New ${kind.toLowerCase()} (English)`}
        value={en}
        onChange={(e) => setEn(e.target.value)}
        maxLength={80}
      />
      <Input
        aria-label={`New ${kind.toLowerCase()} name (Arabic)`}
        dir="rtl"
        placeholder="الاسم بالعربية"
        value={ar}
        onChange={(e) => setAr(e.target.value)}
        maxLength={80}
      />
      <div className="flex items-center gap-2">
        {hasFee && (
          <label className="flex items-center gap-1 text-xs text-muted-foreground">
            AED
            <Input
              aria-label="New area delivery fee (AED)"
              inputMode="decimal"
              className="w-20"
              value={fee}
              onChange={(e) => setFee(e.target.value)}
            />
          </label>
        )}
        <Button type="submit" size="sm" variant="outline">
          <Plus className="h-4 w-4" /> Add {kind.toLowerCase()}
        </Button>
      </div>
    </form>
  );
}

function Fold({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
      >
        {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        {label}
      </button>
      {open && <div className="mt-2 grid gap-2">{children}</div>}
    </div>
  );
}

function ShippingPage() {
  const { data: countries, isError } = useQuery(deliveryQuery);
  if (isError) return <p role="alert">Could not load delivery settings. Refresh to try again.</p>;
  if (!countries) return <p>Loading…</p>;
  const last = (rows: { sort_order: number }[]) =>
    rows.reduce((m, r) => Math.max(m, r.sort_order), -1) + 1;
  return (
    <div className="max-w-4xl pb-20">
      <h1 className="text-4xl uppercase">Shipping &amp; Delivery</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Add the countries, cities and delivery areas you deliver to. Every area has its own
        delivery fee — enter 0 for free delivery. Switch something off to hide it at checkout
        without deleting it. Changes apply to checkout as soon as they are saved.
      </p>
      <div className="mt-8 grid gap-6">
        {countries.map((c) => (
          <section key={c.id} aria-label={c.name_en} className="grid gap-4 border border-border bg-card p-3 sm:p-5">
            <EditRow kind="Country" row={c} warn="All of its cities and areas will be deleted too." />
            <div className="grid gap-4 border-s-2 border-border ps-3 sm:ps-5">
              {c.delivery_cities.map((city) => (
                <div key={city.id} className="grid gap-2">
                  <EditRow kind="City" row={city} warn="All of its areas will be deleted too." />
                  <div className="ps-2 sm:ps-4">
                    <Fold label={`Areas in ${city.name_en} (${city.delivery_areas.length})`}>
                      {city.delivery_areas.map((a) => (
                        <EditRow
                          key={a.id}
                          kind="Area"
                          row={{ ...a, fee: Number(a.fee) }}
                          warn="Existing orders are not affected."
                        />
                      ))}
                      <AddRow kind="Area" parent={{ city_id: city.id }} next={last(city.delivery_areas)} />
                    </Fold>
                  </div>
                </div>
              ))}
              <AddRow kind="City" parent={{ country_id: c.id }} next={last(c.delivery_cities)} />
            </div>
          </section>
        ))}
        <div>
          <h2 className="mb-2 text-xl uppercase">Add a country</h2>
          <AddRow kind="Country" parent={{}} next={last(countries)} />
        </div>
      </div>
    </div>
  );
}
