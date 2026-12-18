/**
 * Seeds categories and collections from the brand content layer, plus a small set of
 * SAMPLE products (tag "sample") so the storefront has something to render.
 *   npm run db:seed      add / refresh
 *   npm run db:unseed    remove sample products only
 * Sample products get illustrations from scripts/sample-images (made by gen-sample-images.mjs),
 * uploaded to Cloudinary when CLOUDINARY_URL is set. Replace them with real photos in /admin/products.
 */
import { existsSync } from "node:fs";
import { v2 as cloudinary } from "cloudinary";
import type { Types } from "mongoose";
import { connectToDatabase, disconnectFromDatabase } from "../src/lib/db/mongoose";
import {
  categories as cmsCategories,
  collections as cmsCollections,
} from "../src/modules/cms/content";
import {
  CatalogueCollectionModel,
  CouponModel,
  InventoryBalanceModel,
  WarehouseModel,
  CategoryModel,
  ProductModel,
  ProductVariantModel,
  ProductMediaModel,
} from "../src/models";

const unseed = process.argv.includes("--unseed");

type Sample = {
  slug: string;
  name: string;
  category: string;
  collections: string[];
  fabric: string;
  workType?: string;
  occasion: string[];
  short: string;
  mto?: boolean;
  variants: {
    color: string;
    hex: string;
    sizes: string[];
    mrp: number;
    selling: number;
    policy?: string;
  }[];
};

const SAMPLES: Sample[] = [
  {
    slug: "sample-royal-zari-anarkali",
    name: "Royal Zari Anarkali",
    category: "anarkalis",
    collections: ["festive"],
    fabric: "Silk",
    workType: "Zari",
    occasion: ["festive", "wedding"],
    short: "Sample product. A zari-embroidered Anarkali.",
    variants: [
      {
        color: "Wine",
        hex: "#762F3A",
        sizes: ["S", "M", "L"],
        mrp: 599900,
        selling: 399900,
      },
      {
        color: "Ivory",
        hex: "#F3EBDD",
        sizes: ["M"],
        mrp: 649900,
        selling: 449900,
        policy: "MADE_TO_ORDER_ONLY",
      },
    ],
  },
  {
    slug: "sample-banarasi-silk-saree",
    name: "Banarasi Silk Saree",
    category: "sarees",
    collections: ["heritage-weaves", "festive"],
    fabric: "Silk",
    workType: "Handloom",
    occasion: ["wedding", "festive"],
    short: "Sample product. A handwoven silk saree.",
    variants: [
      { color: "Emerald", hex: "#1F6B4A", sizes: ["FREE"], mrp: 849900, selling: 849900 },
    ],
  },
  {
    slug: "sample-georgette-saree",
    name: "Georgette Drape Saree",
    category: "sarees",
    collections: ["festive"],
    fabric: "Georgette",
    occasion: ["haldi", "mehendi"],
    short: "Sample product. A lightweight georgette saree.",
    variants: [
      {
        color: "Marigold",
        hex: "#D9A21B",
        sizes: ["FREE"],
        mrp: 459900,
        selling: 349900,
      },
    ],
  },
  {
    slug: "sample-bridal-lehenga",
    name: "Embroidered Bridal Lehenga",
    category: "lehengas",
    collections: ["festive", "made-to-measure"],
    fabric: "Velvet",
    workType: "Resham",
    occasion: ["wedding"],
    short: "Sample product. A bridal lehenga.",
    mto: true,
    variants: [
      {
        color: "Wine",
        hex: "#762F3A",
        sizes: ["S", "M", "L"],
        mrp: 1899900,
        selling: 1599900,
        policy: "MADE_TO_ORDER_ONLY",
      },
    ],
  },
  {
    slug: "sample-mehendi-lehenga",
    name: "Mehendi Green Lehenga",
    category: "lehengas",
    collections: ["festive"],
    fabric: "Organza",
    occasion: ["mehendi", "festive"],
    short: "Sample product. A lightweight organza lehenga.",
    variants: [
      {
        color: "Sage",
        hex: "#8A9A5B",
        sizes: ["S", "M", "L", "XL"],
        mrp: 1299900,
        selling: 1099900,
      },
    ],
  },
  {
    slug: "sample-chikankari-kurta-set",
    name: "Chikankari Kurta Set",
    category: "kurta-sets",
    collections: ["heritage-weaves"],
    fabric: "Cotton",
    workType: "Chikankari",
    occasion: ["festive"],
    short: "Sample product. A hand-embroidered kurta set.",
    variants: [
      {
        color: "Ivory",
        hex: "#F3EBDD",
        sizes: ["S", "M", "L", "XL"],
        mrp: 349900,
        selling: 299900,
      },
      {
        color: "Powder blue",
        hex: "#A9C3D9",
        sizes: ["M", "L"],
        mrp: 349900,
        selling: 299900,
      },
    ],
  },
  {
    slug: "sample-silk-blend-coord",
    name: "Silk-blend Co-ord Set",
    category: "kurta-sets",
    collections: [],
    fabric: "Silk blend",
    occasion: ["festive"],
    short: "Sample product. A modern co-ord set.",
    variants: [
      {
        color: "Gold",
        hex: "#B3935A",
        sizes: ["S", "M", "L"],
        mrp: 549900,
        selling: 449900,
      },
    ],
  },
  {
    slug: "sample-printed-anarkali",
    name: "Printed Day Anarkali",
    category: "anarkalis",
    collections: ["heritage-weaves"],
    fabric: "Cotton",
    occasion: ["haldi"],
    short: "Sample product. A printed daytime Anarkali.",
    variants: [
      {
        color: "Saffron",
        hex: "#E8871E",
        sizes: ["S", "M", "L"],
        mrp: 249900,
        selling: 199900,
      },
    ],
  },
];

const IMAGE_DIR = new URL("./sample-images/", import.meta.url);
const SAMPLE_FOLDER = "wardrobewell/products/samples";

/** Uploads (once) the two illustrations for a sample and records them as product media. */
async function attachImages(
  slug: string,
  name: string,
  productId: Types.ObjectId,
  work: string | undefined,
) {
  if (!process.env.CLOUDINARY_URL) return 0;
  let n = 0;
  for (const i of [1, 2]) {
    const file = new URL(`${slug}-${i}.jpg`, IMAGE_DIR);
    if (!existsSync(file)) continue;
    const publicId = `${SAMPLE_FOLDER}/${slug}-${i}`;
    if (await ProductMediaModel.exists({ publicId })) {
      n++;
      continue;
    }
    // Public IDs are fixed, so a re-run after a half-finished one overwrites rather than duplicating.
    await cloudinary.uploader.upload(file.pathname.replace(/^\/([A-Za-z]:)/, "$1"), {
      public_id: publicId,
      overwrite: true,
      resource_type: "image",
    });
    await ProductMediaModel.create({
      productId,
      type: "IMAGE",
      publicId,
      alt: i === 1 ? `${name}, front view` : `${name}, ${work ?? "fabric"} detail`,
      sortOrder: i - 1,
      width: 1200,
      height: 1600,
    });
    n++;
  }
  return n;
}

async function main() {
  await connectToDatabase();

  if (unseed) {
    const sample = await ProductModel.find({ tags: "sample" }, { _id: 1 }).lean();
    const ids = sample.map((p) => p._id);
    const variantIds = (
      await ProductVariantModel.find({ productId: { $in: ids } }, { _id: 1 }).lean()
    ).map((v) => v._id);
    await ProductMediaModel.deleteMany({ productId: { $in: ids } });
    await InventoryBalanceModel.deleteMany({ variantId: { $in: variantIds } });
    await ProductVariantModel.deleteMany({ productId: { $in: ids } });
    await CatalogueCollectionModel.updateMany(
      {},
      { $pull: { productIds: { $in: ids } } },
    );
    await CouponModel.deleteMany({ description: "sample" });
    const res = await ProductModel.deleteMany({ _id: { $in: ids } });
    console.log(`removed ${res.deletedCount} sample products`);
    return;
  }

  const catIds = new Map<string, unknown>();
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
  const colDocs = new Map<string, { _id: unknown }>();
  for (const [i, c] of cmsCollections.entries()) {
    const doc = await CatalogueCollectionModel.findOneAndUpdate(
      { slug: c.slug },
      { $set: { name: c.name, description: c.intro, sortOrder: i, status: "ACTIVE" } },
      { upsert: true, returnDocument: "after" },
    );
    colDocs.set(c.slug, doc);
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

  let imagesAttached = 0;
  for (const s of SAMPLES) {
    const product = await ProductModel.findOneAndUpdate(
      { slug: s.slug },
      {
        $set: {
          name: s.name,
          shortDescription: s.short,
          description: `${s.short} Replace with real product copy before launch.`,
          status: "PUBLISHED",
          categoryIds: [catIds.get(s.category)],
          tags: ["sample"],
          fabric: s.fabric,
          workType: s.workType,
          occasion: s.occasion,
          isMadeToOrderAvailable: !!s.mto,
          publishedAt: new Date(),
        },
      },
      { upsert: true, returnDocument: "after" },
    );
    let n = 0;
    for (const v of s.variants) {
      for (const size of v.sizes) {
        n++;
        const sku =
          `${s.slug.replace("sample-", "SMP-").toUpperCase().slice(0, 28)}-${v.color.slice(0, 2).toUpperCase()}${size}`.replace(
            /[^A-Z0-9-]/g,
            "",
          );
        const variant = await ProductVariantModel.findOneAndUpdate(
          { productId: product._id, color: v.color, size },
          {
            $set: {
              sku,
              colorHex: v.hex,
              price: { mrp: v.mrp, selling: v.selling, taxRateBps: 500 },
              status: "ACTIVE",
              fulfillmentPolicy: v.policy ?? "OWN_ONLY",
              productionLeadDays: v.policy === "MADE_TO_ORDER_ONLY" ? 21 : undefined,
              sortOrder: n,
            },
          },
          { upsert: true, returnDocument: "after" },
        );
        if (v.policy !== "MADE_TO_ORDER_ONLY") {
          await InventoryBalanceModel.updateOne(
            {
              variantId: variant!._id,
              sourceType: "OWN",
              locationKey: String(warehouse._id),
            },
            { $setOnInsert: { warehouseId: warehouse._id, onHand: 8, reserved: 0 } },
            { upsert: true },
          );
        }
      }
    }
    imagesAttached += await attachImages(s.slug, s.name, product._id, s.workType);
    for (const c of s.collections) {
      await CatalogueCollectionModel.updateOne(
        { slug: c },
        { $addToSet: { productIds: product._id } },
      );
    }
  }
  console.log(
    `seeded ${cmsCategories.length} categories, ${cmsCollections.length} collections, ${SAMPLES.length} sample products, ${imagesAttached} product images`,
  );
}

main()
  .then(() => disconnectFromDatabase())
  .catch(async (e) => {
    console.error(e);
    await disconnectFromDatabase();
    process.exit(1);
  });
