import { describe, expect, it } from "vitest";
import { slugify, uniqueSlug } from "./slug";
describe("uniqueSlug", () => {
  it("keeps a free slug", () => expect(uniqueSlug("a", ["b"])).toBe("a"));
  it("adds -2 on conflict", () => expect(uniqueSlug("a", ["a"])).toBe("a-2"));
  it("skips taken suffixes", () => expect(uniqueSlug("a", ["a", "a-2"])).toBe("a-3"));
  it("slugifies", () => expect(slugify(" Black – Photo! ")).toBe("black-photo"));
});
