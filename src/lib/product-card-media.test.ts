import { describe, expect, it } from "vitest";
import type { Product } from "./store";
import { productCardPhotos } from "./product-card-media";

const photo = (asset: string, name: string) => `/__l5e/assets-v1/${asset}/${name}`;
const product = (urls: string[]) => ({ product_images: urls.map((url, sort_order) => ({ url, sort_order, kind: "image" })) }) as Product;

describe("correct original sunglasses card photos", () => {
  it("restores Black photochromic's original instead of its promotional composite", () => {
    const original = photo("b041d1aa-98a1-4072-9337-476d640aad45", "enduro-09.jpg");
    expect(productCardPhotos(product([original, photo("cdf1e2ab-eb12-4ff0-8ca3-d8a8257917c7", "enduro-07.jpg")]))).toEqual([original]);
  });
  it("keeps correctly owned smoke photos on both product records", () => {
    const black = photo("e2462c30-1452-4cce-9aff-a0e1667df23b", "enduro-10.jpg");
    const gloss = photo("1943ca37-b04d-4334-80a4-f7cefd6ed321", "enduro-gloss-black-smoke.jpg");
    expect(productCardPhotos(product([black]))).toEqual([black]);
    expect(productCardPhotos(product([gloss]))).toEqual([gloss]);
  });
  it("preserves the original assigned Crystal Clear photograph", () => {
    const original = photo("45276f6f-e13c-49ff-b67d-26ffa5e64745", "enduro-crystal-clear.jpg");
    expect(productCardPhotos(product([original]))).toEqual([original]);
  });
  it("excludes White and Sand promotional cards and duplicate White originals", () => {
    const white = photo("a480d328-d786-4bad-8e21-cb1c50fd5371", "enduro-04.jpg");
    expect(productCardPhotos(product([white, photo("7ecc7052-02f6-4346-806d-ab154b12537d", "enduro-03.jpg"), photo("e24cccee-bceb-4571-a8d3-08bc571564c8", "enduro-24.jpg")]))).toEqual([white]);
    const sand = photo("455f6138-17ce-4ca8-abba-577f6a34b619", "enduro-06.jpg");
    expect(productCardPhotos(product([sand, photo("6b5f0e45-600f-463d-97dd-0f052f3037af", "enduro-08.jpg")]))).toEqual([sand]);
  });
  it("does not change product records or suppress distinct original angles", () => {
    const p = product(["/original-front.jpg", "/original-side.jpg"]);
    const before = JSON.stringify(p);
    expect(productCardPhotos(p)).toEqual(["/original-front.jpg", "/original-side.jpg"]);
    expect(JSON.stringify(p)).toBe(before);
  });
});