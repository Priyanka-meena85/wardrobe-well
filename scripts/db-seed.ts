/**
 * Seeds categories and collections from the brand content layer plus a DEMONSTRATION catalogue
 * (scripts/catalog-data.ts: 42 products, every one tagged "sample").
 *   npm run db:seed      add / refresh (safe to re-run: upserts by slug and SKU, uploads images once)
 *   npm run db:unseed    remove every sample product, its variants, stock and images
 * Product images are generated illustrations, uploaded to Cloudinary when CLOUDINARY_URL is set.
 * Replace them with real photography in /admin/products. Ratings are demonstration values too.
 */
import { v2 as cloudinary } from "cloudinary";
import type { Types } from "mongoose";
import { connectToDatabase, disconnectFromDatabase } from "../src/lib/db/mongoose";
import {
  categories as cmsCategories,
  collections as cmsCollections,
} from "../src/modules/cms/content";
import {
  CatalogueCollectionModel,
  CategoryModel,
  CouponModel,
  InventoryBalanceModel,
  ProductMediaModel,
  ProductModel,
  ProductVariantModel,
  WarehouseModel,
} from "../src/models";
import { CATALOG, careFor, type CatalogProduct } from "./catalog-data";
import { renderProductImages } from "./illustrate";

const unseed = process.argv.includes("--unseed");
const SAMPLE_FOLDER = "wardrobewell/products/catalog";
const SIZES = {
  std: ["XS", "S", "M", "L", "XL", "XXL"],
  free: ["FREE"],
  lehenga: ["XS", "S", "M", "L", "XL"],
} as const;
const COLLECTIONS: Record<string, (p: CatalogProduct) => boolean> = {
  festive: (p) => p.occasion.includes("festive") || p.category === "festive-wear",
  "heritage-weaves": (p) =>
    /banarasi|kanjivaram|chanderi|handloom|phulkari|bandhani|brocade/i.test(
      `${p.fabric} ${p.tags.join(" ")}`,
    ),
  "made-to-measure": (p) => !!p.mto || p.category === "wedding-collection",
};

const hash = (s: string) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
const occasionText: Record<string, string> = {
  "wedding-guest": "wedding-guest dressing",
  festive: "festive celebrations",
  everyday: "everyday elegance",
  party: "evening occasions",
  wedding: "the wedding itself",
};

function describe(p: CatalogProduct) {
  const occ = p.occasion.map((o) => occasionText[o] ?? o).join(", ");
  const colours = p.colors.map((c) => c[0].toLowerCase()).join(" and ");
  return `${p.story}\n\nCrafted in ${p.fabric.toLowerCase()} with ${p.workType.toLowerCase()}, in a ${p.fit.toLowerCase()}. Available in ${colours}. Chosen for ${occ}.${p.mto ? "\n\nMade to your measurements: ready to dispatch about 21 days after you order." : ""}`;
}
const seoTitle = (p: CatalogProduct, cat: string) => `${p.name} | ${cat}`.slice(0, 70);
const seoDesc = (p: CatalogProduct) =>
  `${p.story.split(". ")[0]}. ${p.fabric}, ${p.workType.toLowerCase()}. Free shipping above ₹2,999.`
    .replace(/\.\./g, ".")
    .slice(0, 160);

async function upload(publicId: string, buf: Buffer) {
  await new Promise<void>((resolve, reject) =>
    cloudinary.uploader
      .upload_stream(
        { public_id: publicId, overwrite: true, resource_type: "image" },
        (e) => (e ? reject(e) : resolve()),
      )
      .end(buf),
  );
}

/** Uploads (once) three views and records them as product media, in order: front, back, detail. */
async function attachImages(p: CatalogProduct, productId: Types.ObjectId) {
  if (!process.env.CLOUDINARY_URL) return 0;
  const labels = ["front view", "back view", "fabric and work detail"];
  let buffers: Buffer[] | null = null;
  let n = 0;
  for (let i = 0; i < 3; i++) {
    const publicId = `${SAMPLE_FOLDER}/${p.slug}-${i + 1}`;
    if (!(await ProductMediaModel.exists({ publicId }))) {
      buffers ??= await renderProductImages(p);
      await upload(publicId, buffers[i]!);
      await ProductMediaModel.create({
        productId,
        type: "IMAGE",
        publicId,
        alt: `${p.name}, ${labels[i]}`,
        sortOrder: i,
        width: 1200,
        height: 1500,
      });
    }
    n++;
  }
  await ProductModel.updateOne(
    { _id: productId },
    {
      $set: {
        primaryImagePublicId: `${SAMPLE_FOLDER}/${p.slug}-1`,
        secondaryImagePublicId: `${SAMPLE_FOLDER}/${p.slug}-2`,
      },
    },
  );
  return n;
}

async function removeSamples() {
  const sample = await ProductModel.find({ tags: "sample" }, { _id: 1 }).lean();
  const ids = sample.map((p) => p._id);
  const variantIds = (
    await ProductVariantModel.find({ productId: { $in: ids } }, { _id: 1 }).lean()
  ).map((v) => v._id);
  const media = await ProductMediaModel.find(
    { productId: { $in: ids } },
    { publicId: 1 },
  ).lean();
  if (process.env.CLOUDINARY_URL && media.length) {
    for (const m of media)
      await cloudinary.uploader
        .destroy(m.publicId, { invalidate: true })
        .catch(() => undefined);
  }
  await ProductMediaModel.deleteMany({ productId: { $in: ids } });
  await InventoryBalanceModel.deleteMany({ variantId: { $in: variantIds } });
  await ProductVariantModel.deleteMany({ productId: { $in: ids } });
  await CatalogueCollectionModel.updateMany({}, { $pull: { productIds: { $in: ids } } });
  const res = await ProductModel.deleteMany({ _id: { $in: ids } });
  return res.deletedCount;
}

async function main() {
  await connectToDatabase();

  if (unseed) {
    await CouponModel.deleteMany({ description: "sample" });
    console.log(`removed ${await removeSamples()} sample products`);
    return;
  }

  // Retire the original 8 placeholder products ("Sample product." copy) the first time this runs.
  const legacy = await ProductModel.find({ slug: /^sample-/ }, { _id: 1 }).lean();
  if (legacy.length) {
    await ProductModel.updateMany({ slug: /^sample-/ }, { $set: { tags: ["sample"] } });
    console.log(`removed ${await removeSamples()} legacy placeholder products`);
    // removeSamples also clears current samples; they are recreated below.
  }

  const catIds = new Map<string, Types.ObjectId>();
  for (const [i, c] of cmsCategories.entries()) {
    const doc = await CategoryModel.findOneAndUpdate(
      { slug: c.slug },
      {
        $set: {
          name: c.name,
          description: c.intro,
          sortOrder: i,
          status: "ACTIVE",
          seo: c.seo,
        },
      },
      { upsert: true, returnDocument: "after" },
    );
    catIds.set(c.slug, doc._id);
  }
  for (const [i, c] of cmsCollections.entries()) {
    await CatalogueCollectionModel.findOneAndUpdate(
      { slug: c.slug },
      { $set: { name: c.name, description: c.intro, sortOrder: i, status: "ACTIVE" } },
      { upsert: true },
    );
  }

  const warehouse = await WarehouseModel.findOneAndUpdate(
    { code: "WH-MAIN" },
    {
      $set: {
        name: "Main Warehouse",
        city: "Jaipur",
        state: "Rajasthan",
        status: "ACTIVE",
      },
    },
    { upsert: true, returnDocument: "after" },
  );
  await CouponModel.updateOne(
    { code: "WELCOME10" },
    {
      $setOnInsert: {
        description: "sample",
        type: "PERCENT",
        value: 1000,
        maxDiscount: 50_000,
        perUserLimit: 1,
        status: "ACTIVE",
      },
    },
    { upsert: true },
  );

  let images = 0,
    variants = 0;
  const now = Date.now();
  for (const [idx, p] of CATALOG.entries()) {
    const catName = cmsCategories.find((c) => c.slug === p.category)!.name;
    const product = await ProductModel.findOneAndUpdate(
      { slug: p.slug },
      {
        $set: {
          name: p.name,
          shortDescription: p.story.split(". ")[0]!.replace(/\.$/, "") + ".",
          description: describe(p),
          status: "PUBLISHED",
          categoryIds: [catIds.get(p.category)],
          subcategory: p.sub,
          tags: [...new Set(["sample", ...p.tags, p.category])],
          fabric: p.fabric,
          workType: p.workType,
          pattern: p.pattern,
          fit: p.fit,
          occasion: p.occasion,
          careInstructions: careFor(p.fabric),
          isMadeToOrderAvailable: !!p.mto,
          isFeatured: !!p.flags?.includes("featured"),
          isBestseller: !!p.flags?.includes("best"),
          isNewArrival: !!p.flags?.includes("new"),
          ratingAverage: p.rating,
          ratingCount: p.reviews,
          seo: { title: seoTitle(p, catName), description: seoDesc(p) },
          // Spread publish dates so "newest" ordering is stable and realistic.
          publishedAt: new Date(now - idx * 36 * 3_600_000),
        },
      },
      { upsert: true, returnDocument: "after" },
    );

    let n = 0;
    for (const [color, hex] of p.colors) {
      for (const size of SIZES[p.sizes]) {
        n++;
        const sku = `WW-${p.category
          .replace(/[^a-z]/g, "")
          .slice(0, 3)
          .toUpperCase()}${String(idx + 1).padStart(3, "0")}-${color
          .replace(/[^A-Za-z]/g, "")
          .slice(0, 3)
          .toUpperCase()}-${size}`;
        const mto = !!p.mto;
        const variant = await ProductVariantModel.findOneAndUpdate(
          { productId: product._id, color, size },
          {
            $set: {
              sku,
              colorHex: hex,
              price: {
                mrp: p.mrp * 100,
                selling: p.price * 100,
                taxRateBps: p.price * 100 > 100_000 ? 1200 : 500,
              },
              status: "ACTIVE",
              fulfillmentPolicy: mto ? "MADE_TO_ORDER_ONLY" : "OWN_ONLY",
              productionLeadDays: mto ? 21 : undefined,
              sortOrder: n,
            },
          },
          { upsert: true, returnDocument: "after" },
        );
        variants++;
        if (!mto) {
          // Deterministic stock: mostly 6-20, a few low, a few sold out, so "low stock" and "sold out" UI is exercised.
          const h = hash(sku) % 100;
          const onHand = h < 6 ? 0 : h < 16 ? 2 : 6 + (h % 15);
          await InventoryBalanceModel.updateOne(
            {
              variantId: variant!._id,
              sourceType: "OWN",
              locationKey: String(warehouse._id),
            },
            { $setOnInsert: { warehouseId: warehouse._id, onHand, reserved: 0 } },
            { upsert: true },
          );
        }
      }
    }
    for (const [slug, match] of Object.entries(COLLECTIONS)) {
      if (match(p))
        await CatalogueCollectionModel.updateOne(
          { slug },
          { $addToSet: { productIds: product._id } },
        );
    }
    images += await attachImages(p, product._id);
  }
  console.log(
    `seeded ${cmsCategories.length} categories, ${cmsCollections.length} collections, ${CATALOG.length} products, ${variants} variants, ${images} product images`,
  );
}

main()
  .then(() => disconnectFromDatabase())
  .catch(async (e) => {
    console.error(e);
    await disconnectFromDatabase();
    process.exit(1);
  });
