export type CartLineView = {
  id: string;
  variantId: string;
  productSlug: string;
  name: string;
  sku: string;
  size: string;
  color: string;
  imagePublicId?: string;
  unitPrice: number;
  mrp: number;
  quantity: number;
  lineTotal: number;
  notice?: string;
  /** Excluded from totals: removed from sale or out of stock. */
  unavailable: boolean;
  madeToOrderDays?: number;
};

export type CartView = {
  lines: CartLineView[];
  itemCount: number;
  subtotal: number;
  mrpTotal: number;
  savings: number;
  couponCode?: string;
  couponDiscount: number;
  couponMessage?: string;
  shipping: number;
  codFee: number;
  total: number;
  taxIncluded: number;
  freeShippingRemaining: number;
  /** Problems that must be fixed before checkout. */
  issues: string[];
};
