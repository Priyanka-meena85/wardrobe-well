import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Types } from "mongoose";
import { AppError } from "@/lib/api/errors";
import {
  CatalogueCollectionModel,
  CategoryModel,
  ProductModel,
  UserModel,
} from "@/models";
import {
  addMedia,
  addVariant,
  changeProductStatus,
  createProduct,
  deleteVariant,
  removeMedia,
  updateVariant,
} from "@/modules/catalogue/catalogue-admin.service";
import {
  getFacets,
  getPublishedProductBySlug,
  listProducts,
} from "@/modules/catalogue/catalogue.service";
import {
  listApprovedReviews,
  moderateReview,
  submitReview,
} from "@/modules/catalogue/review.service";
import { listQuerySchema, type VariantInput } from "@/modules/catalogue/schemas";
import { clearCollections, startTestDatabase, stopTestDatabase } from "./db";

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);
beforeEach(clearCollections);

const actor = new Types.ObjectId().toString();
const q = (o: Record<string, unknown> = {}) => listQuerySchema.parse(o);
const variant = (o: Partial<VariantInput> = {}): VariantInput => ({
  sku: "SKU-1",
  size: "M",
  color: "Wine",
  mrp: 400000,
  selling: 300000,
  taxRateBps: 500,
  status: "ACTIVE",
  fulfillmentPolicy: "OWN_ONLY",
  ...o,
});

async function publishable(
  name: string,
  opts: {
    cat?: string;
    fabric?: string;
    occasion?: string[];
    variants?: Partial<VariantInput>[];
  } = {},
) {
  const cat = await CategoryModel.findOneAndUpdate(
    { slug: opts.cat ?? "sarees" },
    { $set: { name: opts.cat ?? "Sarees" } },
    { upsert: true, returnDocument: "after" },
  );
  const { id } = await createProduct(
    {
      name,
      categoryIds: [cat._id.toString()],
      tags: [],
      occasion: opts.occasion ?? [],
      isMadeToOrderAvailable: false,
      description: "A long enough product description.",
      fabric: opts.fabric,
    },
    actor,
  );
  const vs = opts.variants ?? [{}];
  for (const [i, v] of vs.entries())
    await addVariant(
      id,
      variant({ sku: `${name.slice(0, 3).toUpperCase()}-${i}`, ...v }),
    );
  await addMedia(id, {
    publicId: `wardrobewell/products/${name.replace(/\W/g, "")}`,
    alt: name,
  });
  await changeProductStatus(id, "PUBLISHED", actor);
  return id;
}

describe("publish rules", () => {
  it("blocks publishing until description, category, image and variant exist, and lists every gap", async () => {
    const { id } = await createProduct(
      {
        name: "Bare Saree",
        categoryIds: [],
        tags: [],
        occasion: [],
        isMadeToOrderAvailable: false,
      },
      actor,
    );
    const err = await changeProductStatus(id, "PUBLISHED", actor).catch((e) => e);
    expect(err).toBeInstanceOf(AppError);
    expect(err.details).toHaveLength(4);
  });
  it("never exposes drafts or archived products to the storefront", async () => {
    const id = await publishable("Hidden Saree");
    expect((await listProducts(q())).total).toBe(1);
    await changeProductStatus(id, "DRAFT", actor);
    expect((await listProducts(q())).total).toBe(0);
    expect(await getPublishedProductBySlug("hidden-saree")).toBeNull();
  });
  it("refuses to deactivate or delete the last active variant of a published product", async () => {
    const id = await publishable("Solo Saree");
    const detail = await getPublishedProductBySlug("solo-saree");
    const v = detail!.variants[0]!;
    await expect(
      updateVariant(id, v.id, variant({ sku: v.sku, status: "INACTIVE" })),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(deleteVariant(id, v.id)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });
  it("drops a product back to draft if its last image is removed", async () => {
    const id = await publishable("Photo Saree");
    const m = (await getPublishedProductBySlug("photo-saree"))!.media[0]!;
    await removeMedia(id, m.id);
    expect((await ProductModel.findById(id))!.status).toBe("DRAFT");
  });
});

describe("catalogue integrity", () => {
  it("generates unique slugs for same-named products", async () => {
    const a = await createProduct(
      {
        name: "Twin",
        categoryIds: [],
        tags: [],
        occasion: [],
        isMadeToOrderAvailable: false,
      },
      actor,
    );
    const b = await createProduct(
      {
        name: "Twin",
        categoryIds: [],
        tags: [],
        occasion: [],
        isMadeToOrderAvailable: false,
      },
      actor,
    );
    expect(a.slug).toBe("twin");
    expect(b.slug).toBe("twin-2");
  });
  it("rejects duplicate SKUs and duplicate colour/size", async () => {
    const { id } = await createProduct(
      {
        name: "Dup",
        categoryIds: [],
        tags: [],
        occasion: [],
        isMadeToOrderAvailable: false,
      },
      actor,
    );
    await addVariant(id, variant());
    await expect(addVariant(id, variant({ size: "L" }))).rejects.toMatchObject({
      code: "CONFLICT",
    });
    await expect(addVariant(id, variant({ sku: "SKU-2" }))).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });
  it("only accepts images from the product media folder", async () => {
    const { id } = await createProduct(
      {
        name: "Img",
        categoryIds: [],
        tags: [],
        occasion: [],
        isMadeToOrderAvailable: false,
      },
      actor,
    );
    await expect(
      addMedia(id, { publicId: "someone-elses/file", alt: "" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
  it("rejects categories that do not exist", async () => {
    await expect(
      createProduct(
        {
          name: "X1",
          categoryIds: [new Types.ObjectId().toString()],
          tags: [],
          occasion: [],
          isMadeToOrderAvailable: false,
        },
        actor,
      ),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});

describe("listing, filters and search", () => {
  beforeEach(async () => {
    await publishable("Silk Anarkali", {
      cat: "anarkalis",
      fabric: "Silk",
      occasion: ["wedding"],
      variants: [
        { size: "S", color: "Wine", selling: 400000, mrp: 500000 },
        { size: "M", color: "Ivory", selling: 450000, mrp: 500000 },
      ],
    });
    await publishable("Cotton Kurta", {
      cat: "kurta-sets",
      fabric: "Cotton",
      occasion: ["festive"],
      variants: [{ size: "M", color: "Blue", selling: 150000, mrp: 150000 }],
    });
    await publishable("Georgette Saree", {
      cat: "sarees",
      fabric: "Georgette",
      occasion: ["haldi"],
      variants: [{ size: "FREE", color: "Marigold", selling: 250000, mrp: 300000 }],
    });
  });

  it("filters by category slug", async () => {
    const r = await listProducts(q({ category: "anarkalis" }));
    expect(r.items.map((i) => i.name)).toEqual(["Silk Anarkali"]);
    expect((await listProducts(q({ category: "nope" }))).total).toBe(0);
  });
  it("includes sub-categories in a parent category", async () => {
    const parent = await CategoryModel.findOne({ slug: "sarees" });
    await CategoryModel.create({
      name: "Silk Sarees",
      slug: "silk-sarees",
      parentId: parent!._id,
    });
    await publishable("Child Saree", { cat: "silk-sarees" });
    const r = await listProducts(q({ category: "sarees" }));
    expect(r.items.map((i) => i.name).sort()).toEqual(["Child Saree", "Georgette Saree"]);
  });
  it("applies variant filters together on the same variant", async () => {
    expect((await listProducts(q({ size: "S", color: "Wine" }))).total).toBe(1);
    // Wine exists, size M exists, but never together.
    expect((await listProducts(q({ size: "M", color: "Wine" }))).total).toBe(0);
  });
  it("filters by price range in rupees and reports the matching minimum price", async () => {
    const r = await listProducts(q({ minPrice: "2000", maxPrice: "4200" }));
    expect(r.items.map((i) => i.name).sort()).toEqual([
      "Georgette Saree",
      "Silk Anarkali",
    ]);
    expect(r.items.find((i) => i.name === "Silk Anarkali")!.selling).toBe(400000);
  });
  it("filters by fabric (case-insensitive) and occasion", async () => {
    expect((await listProducts(q({ fabric: "silk" }))).total).toBe(1);
    expect((await listProducts(q({ occasion: "HALDI" }))).total).toBe(1);
  });
  it("treats regex characters in filters literally", async () => {
    expect((await listProducts(q({ fabric: ".*" }))).total).toBe(0);
  });
  it("sorts by price both ways", async () => {
    const asc = (await listProducts(q({ sort: "price-asc" }))).items.map(
      (i) => i.selling,
    );
    expect(asc).toEqual([...asc].sort((a, b) => a - b));
    const desc = (await listProducts(q({ sort: "price-desc" }))).items.map(
      (i) => i.selling,
    );
    expect(desc).toEqual([...desc].sort((a, b) => b - a));
  });
  it("paginates without overlap", async () => {
    const p1 = await listProducts(q({ limit: 2, page: 1, sort: "price-asc" }));
    const p2 = await listProducts(q({ limit: 2, page: 2, sort: "price-asc" }));
    expect(p1.total).toBe(3);
    expect(p1.totalPages).toBe(2);
    expect(p1.items).toHaveLength(2);
    expect(p2.items).toHaveLength(1);
    expect(new Set([...p1.items, ...p2.items].map((i) => i.id)).size).toBe(3);
  });
  it("searches by text", async () => {
    await ProductModel.syncIndexes();
    const r = await listProducts(q({ q: "anarkali" }));
    expect(r.items.map((i) => i.name)).toEqual(["Silk Anarkali"]);
  });
  it("lists a collection's products only", async () => {
    const ids = (await listProducts(q())).items.slice(0, 1).map((i) => i.id);
    await CatalogueCollectionModel.create({
      name: "Festive",
      slug: "festive",
      productIds: ids,
    });
    expect((await listProducts(q({ collection: "festive" }))).total).toBe(1);
    expect((await listProducts(q({ collection: "missing" }))).total).toBe(0);
  });
  it("hides inactive variants from price and facets", async () => {
    const id = (await listProducts(q({ category: "anarkalis" }))).items[0]!.id;
    const detail = (await getPublishedProductBySlug("silk-anarkali"))!;
    const cheap = detail.variants.find((v) => v.size === "S")!;
    await updateVariant(
      id,
      cheap.id,
      variant({
        sku: cheap.sku,
        size: "S",
        color: "Wine",
        selling: 400000,
        mrp: 500000,
        status: "INACTIVE",
      }),
    );
    expect((await listProducts(q({ category: "anarkalis" }))).items[0]!.selling).toBe(
      450000,
    );
    expect((await getFacets()).sizes).not.toContain("S");
  });
  it("builds facets from published products only", async () => {
    const f = await getFacets();
    expect(f.sizes).toEqual(expect.arrayContaining(["M", "FREE"]));
    expect(f.fabrics).toEqual(["Cotton", "Georgette", "Silk"]);
    expect(f.price).toEqual({ min: 150000, max: 450000 });
  });
});

describe("reviews", () => {
  const customer = async () => {
    const u = await UserModel.create({
      name: "Asha Rao",
      email: `a${Math.random()}@example.com`,
      accountType: "CUSTOMER",
    });
    return {
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      accountType: "CUSTOMER" as const,
      permissions: [],
    };
  };

  it("holds reviews for moderation, shows only first name, and recomputes ratings from approved reviews", async () => {
    const id = await publishable("Reviewed Saree");
    const u1 = await customer();
    const u2 = await customer();
    const r1 = await submitReview(u1, id, {
      rating: 5,
      body: "Beautiful fabric and fit.",
    });
    await submitReview(u2, id, { rating: 3, body: "Decent, colour slightly off." });

    expect((await listApprovedReviews(id)).total).toBe(0);
    expect((await ProductModel.findById(id))!.ratingCount).toBe(0);

    await moderateReview(r1.id, "APPROVED", actor);
    const list = await listApprovedReviews(id);
    expect(list.total).toBe(1);
    expect(list.items[0]!.authorName).toBe("Asha");
    expect(list.items[0]!.verifiedPurchase).toBe(false);
    const p = await ProductModel.findById(id);
    expect(p!.ratingCount).toBe(1);
    expect(p!.ratingAverage).toBe(5);
  });
  it("allows one review per customer per product", async () => {
    const id = await publishable("Once Saree");
    const u = await customer();
    await submitReview(u, id, { rating: 4, body: "Good quality overall." });
    await expect(
      submitReview(u, id, { rating: 5, body: "Trying a second time." }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });
  it("rejects staff and reviews of unpublished products", async () => {
    const id = await publishable("Closed Saree");
    await expect(
      submitReview(
        { id: actor, name: "S", email: "s@x.co", accountType: "STAFF", permissions: [] },
        id,
        { rating: 5, body: "Staff reviewing it." },
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await changeProductStatus(id, "DRAFT", actor);
    await expect(
      submitReview(await customer(), id, { rating: 5, body: "Not published yet." }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
