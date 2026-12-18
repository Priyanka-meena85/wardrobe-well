import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Types } from "mongoose";
import {
  CategoryModel,
  ProductMediaModel,
  ProductModel,
  ProductVariantModel,
  UserModel,
} from "@/models";
import { clearCollections, startTestDatabase, stopTestDatabase } from "./db";

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);
beforeEach(clearCollections);

const price = { mrp: 399900, selling: 399900, taxRateBps: 500 };

describe("model constraints", () => {
  it("enforces unique user email", async () => {
    await UserModel.create({ name: "A", email: "a@example.com" });
    await expect(
      UserModel.create({ name: "B", email: "A@example.com" }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it("allows many users without a phone but unique phones when present", async () => {
    await UserModel.create({ name: "A", email: "a@example.com" });
    await UserModel.create({ name: "B", email: "b@example.com" });
    await UserModel.create({ name: "C", email: "c@example.com", phone: "+919876543210" });
    await expect(
      UserModel.create({ name: "D", email: "d@example.com", phone: "+919876543210" }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it("rejects malformed phone numbers", async () => {
    await expect(
      UserModel.create({ name: "A", email: "a@example.com", phone: "98765" }),
    ).rejects.toThrow();
  });

  it("never returns passwordHash unless selected", async () => {
    await UserModel.create({ name: "A", email: "a@example.com", passwordHash: "x" });
    const plain = await UserModel.findOne({ email: "a@example.com" }).lean();
    expect(plain).not.toHaveProperty("passwordHash");
    const withHash = await UserModel.findOne({ email: "a@example.com" })
      .select("+passwordHash")
      .lean();
    expect(withHash?.passwordHash).toBe("x");
  });

  it("enforces unique product slug and category slug", async () => {
    await ProductModel.create({ name: "P", slug: "royal-anarkali" });
    await expect(
      ProductModel.create({ name: "P2", slug: "royal-anarkali" }),
    ).rejects.toMatchObject({ code: 11000 });
    await CategoryModel.create({ name: "Sarees", slug: "sarees" });
    await expect(
      CategoryModel.create({ name: "S2", slug: "sarees" }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it("rejects invalid slugs", async () => {
    await expect(ProductModel.create({ name: "P", slug: "Bad Slug!" })).rejects.toThrow();
  });

  it("enforces unique SKU and unique colour/size per product", async () => {
    const productId = new Types.ObjectId();
    await ProductVariantModel.create({
      productId,
      sku: "AAV-001-WM",
      size: "M",
      color: "Wine",
      price,
    });
    await expect(
      ProductVariantModel.create({
        productId: new Types.ObjectId(),
        sku: "aav-001-wm",
        size: "M",
        color: "Wine",
        price,
      }),
    ).rejects.toMatchObject({ code: 11000 });
    await expect(
      ProductVariantModel.create({
        productId,
        sku: "AAV-001-WM2",
        size: "M",
        color: "Wine",
        price,
      }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it("rejects selling price above MRP and fractional paise", async () => {
    const productId = new Types.ObjectId();
    await expect(
      ProductVariantModel.create({
        productId,
        sku: "AAV-002",
        size: "M",
        color: "Ivory",
        price: { mrp: 100, selling: 200 },
      }),
    ).rejects.toThrow(/exceed MRP/);
    await expect(
      ProductVariantModel.create({
        productId,
        sku: "AAV-003",
        size: "M",
        color: "Ivory",
        price: { mrp: 100.5, selling: 100 },
      }),
    ).rejects.toThrow();
  });

  it("allows shared local product images across products while keeping them unique per product", async () => {
    const p1 = new Types.ObjectId();
    const p2 = new Types.ObjectId();
    await ProductMediaModel.create({
      productId: p1,
      publicId: "/images/products/cat-sarees.jpg",
    });
    await ProductMediaModel.create({
      productId: p2,
      publicId: "/images/products/cat-sarees.jpg",
    });
    await expect(
      ProductMediaModel.create({
        productId: p1,
        publicId: "/images/products/cat-sarees.jpg",
      }),
    ).rejects.toMatchObject({ code: 11000 });
    await expect(
      ProductMediaModel.create({ productId: p1, publicId: "../etc/passwd" }),
    ).rejects.toThrow();
  });
});
