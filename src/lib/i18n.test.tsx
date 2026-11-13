import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider, useI18n } from "./i18n";

afterEach(cleanup);

describe("Language context during module updates", () => {
  it("connects an updated consumer to the already mounted provider", async () => {
    // Re-evaluate the mixed dictionary/provider module as a live update would,
    // retaining its separately owned context and React hook runtime.
    const react = await import("react");
    const context = await import("./i18n-context");
    vi.resetModules();
    vi.doMock("react", () => react);
    vi.doMock("./i18n-context", () => context);
    try {
      const updated = await import("./i18n");
      function Consumer() {
        const { t } = updated.useI18n();
        return <span>{t("nav_shop")}</span>;
      }
      render(<I18nProvider><Consumer /></I18nProvider>);
      expect(screen.getByText("Shop")).toBeDefined();
    } finally {
      vi.doUnmock("react");
      vi.doUnmock("./i18n-context");
    }
  });

  it("still detects a genuinely missing provider", () => {
    function Consumer() {
      useI18n();
      return null;
    }
    expect(() => render(<Consumer />)).toThrow("useI18n outside provider");
  });
});