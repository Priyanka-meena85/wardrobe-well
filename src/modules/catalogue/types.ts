/** Plain, serialisable shapes handed to pages and APIs. Money is integer paise. */
export type ProductListItem = {
  id: string;
  slug: string;
  name: string;
  categoryLabel?: string;
  imagePublicId?: string;
  secondaryImagePublicId?: string;
  mrp: number;
  selling: number;
  badge?: string;
  ratingAverage: number;
  ratingCount: number;
  madeToOrder: boolean;
  isNew: boolean;
};

export type ProductListResult = {
  items: ProductListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type VariantDTO = {
  id: string;
  sku: string;
  size: string;
  color: string;
  colorHex?: string;
  mrp: number;
  selling: number;
  taxRateBps: number;
  status: "ACTIVE" | "INACTIVE";
  fulfillmentPolicy: string;
  productionLeadDays?: number;
};

export type MediaDTO = {
  id: string;
  publicId: string;
  alt: string;
  sortOrder: number;
  variantId?: string;
  width?: number;
  height?: number;
};

export type ProductDetail = {
  id: string;
  slug: string;
  name: string;
  shortDescription?: string;
  description?: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  categories: { id: string; name: string; slug: string }[];
  tags: string[];
  subcategory?: string;
  pattern?: string;
  fit?: string;
  isFeatured: boolean;
  isBestseller: boolean;
  isNewArrival: boolean;
  fabric?: string;
  workType?: string;
  occasion: string[];
  careInstructions?: string;
  isMadeToOrderAvailable: boolean;
  ratingAverage: number;
  ratingCount: number;
  seo?: { title?: string; description?: string };
  variants: VariantDTO[];
  media: MediaDTO[];
  publishedAt?: string;
};

export type Facets = {
  sizes: string[];
  colors: { name: string; hex?: string }[];
  fabrics: string[];
  occasions: string[];
  price: { min: number; max: number } | null;
};

export type ReviewDTO = {
  id: string;
  authorName: string;
  rating: number;
  title?: string;
  body: string;
  verifiedPurchase: boolean;
  createdAt: string;
  fit?: "SMALL" | "TRUE" | "LARGE";
};

/** Share of APPROVED reviews that reported each fit, when enough said so. */
export type FitSummary = {
  total: number;
  small: number;
  trueToSize: number;
  large: number;
};
