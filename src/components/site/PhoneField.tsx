import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { formatNational, PHONE_COUNTRIES, type PhoneCountry } from "@/lib/phone";

type Props = {
  id: string;
  country: PhoneCountry;
  onCountry: (c: PhoneCountry) => void;
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
  lang: "en" | "ar";
};

export function PhoneField({ id, country, onCountry, value, onChange, invalid, lang }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <div dir="ltr" className="flex">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={lang === "ar" ? "اختر الدولة" : "Choose country"}
            className="flex h-10 shrink-0 items-center gap-1 border border-e-0 border-input bg-background px-3 text-sm"
          >
            <span className="text-lg leading-none">{country.flag}</span>
            <span>+{country.dial}</span>
            <ChevronDown className="h-4 w-4 opacity-60" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72 rounded-none p-0">
          <Command>
            <CommandInput placeholder={lang === "ar" ? "ابحث عن دولة…" : "Search country…"} />
            <CommandList>
              <CommandEmpty>{lang === "ar" ? "لا توجد نتائج" : "No country found"}</CommandEmpty>
              {PHONE_COUNTRIES.map((c) => (
                <CommandItem
                  key={c.iso}
                  value={`${c.name_en} ${c.name_ar} ${c.dial} +${c.dial} ${c.iso}`}
                  onSelect={() => {
                    onCountry(c);
                    onChange(formatNational(c, value));
                    setOpen(false);
                  }}
                >
                  <span className="text-lg">{c.flag}</span>
                  <span className="flex-1">{lang === "ar" ? c.name_ar : c.name_en}</span>
                  <span className="text-muted-foreground">+{c.dial}</span>
                  {c.iso === country.iso && <Check className="h-4 w-4" />}
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      <Input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        value={value}
        placeholder={country.example}
        aria-invalid={invalid}
        onChange={(e) => onChange(formatNational(country, e.target.value))}
        className="rounded-none"
      />
    </div>
  );
}
