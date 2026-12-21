/**
 * Seeds categories and collections from the brand content layer plus a DEMONSTRATION catalogue
 * (scripts/catalog-data.ts: 42 products, every one tagged "sample").
 *   npm run db:seed      add / refresh (safe to re-run: upserts by slug and SKU, uploads images once)
 *   npm run db:unseed    remove every sample product, its variants, stock and images
 * Product images are generated illustrations, uploaded to Cloudinary when CLOUDINARY_URL is set.
 * Replace them with real photography in /admin/products. Ratings are demonstration values too.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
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
  HeroSlideModel,
  InventoryBalanceModel,
  ProductMediaModel,
  ProductModel,
  ProductVariantModel,
  WarehouseModel,
} from "../src/models";
import { DEFAULT_HERO_SLIDES } from "../src/components/home/hero-defaults";
import { CATALOG, careFor, type CatalogProduct } from "./catalog-data";

const unseed = process.argv.includes("--unseed");
const refreshImages = process.argv.includes("--refresh-images");
const SIZES = {
  std: ["XS", "S", "M", "L", "XL", "XXL"],
  free: ["FREE"],
  lehenga: ["XS", "S", "M", "L", "XL"],
} as const;
const COLLECTIONS: Record<string, (p: CatalogProduct) => boolean> = {
  festive: (p) => p.occasion.includes("festive") || p.category === "festive-occasion-wear",
  summer: (p) => /cotton|mulmul|muslin|linen/i.test(p.fabric) || p.tags.includes("summer"),
  "office-wear": (p) =>
    p.occasion.includes("everyday") &&
    ["kurtis-tunics", "2-piece-suit-sets", "ethnic-coord-sets"].includes(p.category),
  premium: (p) =>
    p.price >= 5000 || /muslin|chanderi|silk|organza|velvet|brocade/i.test(p.fabric),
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
        {
          public_id: publicId,
          overwrite: true,
          invalidate: true,
          resource_type: "image",
        },
        (e) => (e ? reject(e) : resolve()),
      )
      .end(buf),
  );
}

const CATEGORY_PHOTOS: Record<string, string[]> = {
  "3-piece-suit-sets": [
    "cat-3-piece-suit-sets.jpg",
    "kurta-2.jpg",
    "occasion-wedding-guest.jpg",
    "social-d.jpg",
  ],
  "2-piece-suit-sets": [
    "cat-2-piece-suit-sets.jpg",
    "occasion-everyday.jpg",
    "social-d.jpg",
  ],
  "ethnic-coord-sets": [
    "cat-ethnic-coord-sets.jpg",
    "social-b.jpg",
    "occasion-everyday.jpg",
  ],
  "kurtis-tunics": [
    "cat-kurtis-tunics.jpg",
    "kurta-2.jpg",
    "occasion-everyday.jpg",
  ],
  "bottom-wear": ["cat-bottom-wear.jpg", "social-a.jpg", "occasion-everyday.jpg"],
  "festive-occasion-wear": [
    "cat-festive-occasion-wear.jpg",
    "occasion-wedding-guest.jpg",
    "occasion-party.jpg",
    "occasion-festive.jpg",
    "social-f.jpg",
  ],
};

const photoBufCache = new Map<string, Buffer>();
function loadRealPhoto(file: string): Buffer {
  const cached = photoBufCache.get(file);
  if (cached) return cached;
  const buf = readFileSync(
    path.join(process.cwd(), "public", "images", "products", file),
  );
  photoBufCache.set(file, buf);
  return buf;
}

/** Attaches three real photography views per product, uploading real photos to Cloudinary when configured. */
async function attachImages(p: CatalogProduct, productId: Types.ObjectId) {
  const pool = CATEGORY_PHOTOS[p.category] ?? [
    "cat-ethnic-coord-sets.jpg",
    "social-a.jpg",
    "social-b.jpg",
  ];
  const offset = hash(p.slug) % pool.length;
  const files = [
    pool[offset % pool.length]!,
    pool[(offset + 1) % pool.length]!,
    pool[(offset + 2) % pool.length]!,
  ];
  const labels = ["front view", "alternate view", "detail view"];
  const ids: string[] = [];
  const existing = await ProductMediaModel.find(
    { productId },
    { publicId: 1, width: 1 },
  ).lean();
  const alreadyReal =
    existing.length === files.length && existing.every((m) => m.width === 900);

  if (!alreadyReal || refreshImages) {
    await ProductMediaModel.deleteMany({ productId });
    await Promise.all(
      files.map(async (file, i) => {
        const publicId = process.env.CLOUDINARY_URL
          ? `wardrobewell/products/catalog/${p.slug}-${i + 1}`
          : `/images/products/${file}`;
        if (process.env.CLOUDINARY_URL) {
          await upload(publicId, loadRealPhoto(file));
        }
        await ProductMediaModel.create({
          productId,
          type: "IMAGE",
          publicId,
          alt: `${p.name}, ${labels[i]}`,
          sortOrder: i,
          width: 900,
          height: 1200,
        });
        ids[i] = publicId;
      }),
    );
  } else {
    for (let i = 0; i < files.length; i++) {
      ids.push(
        process.env.CLOUDINARY_URL
          ? `wardrobewell/products/catalog/${p.slug}-${i + 1}`
          : `/images/products/${files[i]!}`,
      );
    }
  }
  await ProductModel.updateOne(
    { _id: productId },
    {
      $set: {
        primaryImagePublicId: ids[0]!,
        secondaryImagePublicId: ids[1]!,
      },
    },
  );
  console.log(`seeded images: ${p.slug}`);
  return ids.length;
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
    for (const m of media) {
      if (!m.publicId.startsWith("/images/")) {
        await cloudinary.uploader
          .destroy(m.publicId, { invalidate: true })
          .catch(() => undefined);
      }
    }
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
  await ProductMediaModel.syncIndexes();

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
  const removedCategories = await CategoryModel.deleteMany({
    slug: { $nin: cmsCategories.map((c) => c.slug) },
  });
  if (removedCategories.deletedCount) {
    console.log(`removed ${removedCategories.deletedCount} stale categories`);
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
  if ((await HeroSlideModel.countDocuments()) === 0) {
    for (const [i, s] of DEFAULT_HERO_SLIDES.entries()) {
      await HeroSlideModel.create({
        imagePublicId: s.imagePublicId,
        alt: s.alt,
        eyebrow: s.eyebrow,
        title: s.title,
        subtitle: s.subtitle,
        primaryCta: s.primaryCta,
        secondaryCta: s.secondaryCta,
        sortOrder: i,
        status: "active",
      });
    }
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
