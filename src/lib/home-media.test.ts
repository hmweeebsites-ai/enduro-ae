import { describe, expect, it } from "vitest";
import { allocateHomeProductPhotos, createPhotoAllocator, originalPhotoKey } from "./home-media";
import type { Product } from "./store";

const asset = (id: string, name: string) => `/__l5e/assets-v1/${id}/${name}`;
describe("homepage original photo uniqueness", () => {
  it("keeps every product record when two records share a photograph", () => {
    const products = ["first", "second"].map((id) => ({ id, product_images: [{ kind: "image", url: "/same-original.jpg" }] })) as Product[];
    const cards = allocateHomeProductPhotos(products, createPhotoAllocator());
    expect(cards.map((card) => card.product.id)).toEqual(["first", "second"]);
    expect(cards.flatMap((card) => card.images)).toEqual(["/same-original.jpg"]);
    expect(products[1]?.product_images[0]?.url).toBe("/same-original.jpg");
  });
  it("displays the repeated White photochromic original only once", () => {
    const take = createPhotoAllocator();
    expect(take([asset("a480d328-d786-4bad-8e21-cb1c50fd5371", "enduro-04.jpg"), asset("e24cccee-bceb-4571-a8d3-08bc571564c8", "enduro-24.jpg")])).toHaveLength(1);
  });
  it("recognizes re-encoded Crystal clear product copies", () => {
    expect(originalPhotoKey(asset("6ee2065a-aa6e-4542-bbb3-9e106559f619", "enduro-05.jpg"))).toBe(originalPhotoKey(asset("45276f6f-e13c-49ff-b67d-26ffa5e64745", "enduro-crystal-clear.jpg")));
  });
  it("does not repeat the hero's smoke original in collection or galleries", () => {
    const take = createPhotoAllocator([asset("6f1cfdad-b5ca-471d-9843-53d8449d9060", "original.jpeg")]);
    expect(take([asset("e2462c30-1452-4cce-9aff-a0e1667df23b", "enduro-10.jpg"), asset("1943ca37-b04d-4334-80a4-f7cefd6ed321", "enduro-gloss-black-smoke.jpg")])).toEqual([]);
  });
  it("deduplicates resized, cropped and signed URLs across gallery positions", () => {
    const take = createPhotoAllocator();
    expect(take(["https://media.example/photo.jpg?width=400", "https://media.example/photo.jpg?width=800&crop=center"])).toHaveLength(1);
    expect(take(["https://media.example/photo.jpg?token=new"])).toEqual([]);
    expect(originalPhotoKey("https://media.example/storage/v1/render/image/sign/product-media/a.jpg?width=200")).toBe(originalPhotoKey("https://media.example/storage/v1/object/sign/product-media/a.jpg?token=x"));
  });
  it("preserves different angles and colourways, and unique horse photos", () => {
    const take = createPhotoAllocator();
    expect(take(["/sand-clear.jpg", "/white-clear.jpg", "/sand-outdoors.jpg", "/horse-1.jpg", "/horse-2.jpg"])).toHaveLength(5);
  });
});