import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/reviews")({ component: Reviews });

function Reviews() {
  const qc = useQueryClient();
  const { data = [], refetch } = useQuery({
    queryKey: ["admin", "reviews"],
    queryFn: async () =>
      (
        await supabase
          .from("customer_reviews")
          .select("*")
          .order("created_at", { ascending: false })
      ).data ?? [],
  });
  const [f, setF] = useState({ customer_name: "", body_en: "", body_ar: "", rating: "" });
  const done = () => {
    refetch();
    qc.invalidateQueries({ queryKey: ["reviews"] });
  };
  const add = async () => {
    if (!f.customer_name || !(f.body_en || f.body_ar)) {
      toast.error("Name and review text are required");
      return;
    }
    const { error } = await supabase
      .from("customer_reviews")
      .insert({ ...f, rating: f.rating ? Number(f.rating) : null });
    if (error) {
      toast.error(error.message);
      return;
    }
    setF({ customer_name: "", body_en: "", body_ar: "", rating: "" });
    done();
  };
  return (
    <div className="max-w-3xl">
      <h1 className="text-4xl uppercase">Customer reviews</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Only add real feedback from your customers. Published reviews show on the homepage.
      </p>
      <div className="mt-6 grid gap-3 border border-border bg-card p-5">
        <Input
          placeholder="Customer name"
          value={f.customer_name}
          onChange={(e) => setF({ ...f, customer_name: e.target.value })}
        />
        <Textarea
          placeholder="Review (English)"
          value={f.body_en}
          onChange={(e) => setF({ ...f, body_en: e.target.value })}
        />
        <Textarea
          dir="rtl"
          placeholder="المراجعة بالعربية"
          value={f.body_ar}
          onChange={(e) => setF({ ...f, body_ar: e.target.value })}
        />
        <select
          value={f.rating}
          onChange={(e) => setF({ ...f, rating: e.target.value })}
          className="h-10 border border-input bg-background px-3 text-sm"
        >
          <option value="">No star rating</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} stars
            </option>
          ))}
        </select>
        <Button onClick={add}>Add review</Button>
      </div>
      <div className="mt-6 grid gap-3">
        {data.map((r) => (
          <div
            key={r.id}
            className="flex items-start gap-4 border border-border bg-card p-4 text-sm"
          >
            <div className="flex-1">
              <p className="font-semibold">
                {r.customer_name} {r.rating ? `· ${r.rating}★` : ""}
              </p>
              <p>{r.body_en}</p>
              <p dir="rtl">{r.body_ar}</p>
            </div>
            <label className="flex items-center gap-2">
              <Switch
                checked={r.is_published}
                onCheckedChange={async (c) => {
                  await supabase
                    .from("customer_reviews")
                    .update({ is_published: c })
                    .eq("id", r.id);
                  done();
                }}
              />
              Shown
            </label>
            <button
              aria-label="Delete"
              onClick={async () => {
                if (confirm("Delete review?")) {
                  await supabase.from("customer_reviews").delete().eq("id", r.id);
                  done();
                }
              }}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
