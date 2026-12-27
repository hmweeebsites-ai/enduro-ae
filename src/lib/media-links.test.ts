import { expect, it } from "vitest";
import { isPrivateMediaUrl, mediaPath, privateMediaUrl } from "./media-links";

it("stores hidden media as a private reference with no access token", () => {
  const url = privateMediaUrl("categories/abc.jpg");
  expect(url).not.toContain("token=");
  expect(url).not.toContain("/object/sign/");
  expect(isPrivateMediaUrl(url)).toBe(true);
  expect(mediaPath(url)).toBe("categories/abc.jpg");
});

it("does not treat a shareable signed link as private", () => {
  const signed = "https://x.example/storage/v1/object/sign/product-media/abc.jpg?token=t";
  expect(isPrivateMediaUrl(signed)).toBe(false);
  expect(mediaPath(signed)).toBe("abc.jpg");
});
