import { createContext } from "react";
import type { DictKey, Lang } from "./i18n";

type I18nValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: DictKey) => string;
  pick: (en?: string | null, ar?: string | null) => string;
};

// Keep context identity stable when React Refresh updates the provider or dictionary.
export const I18n = createContext<I18nValue | null>(null);