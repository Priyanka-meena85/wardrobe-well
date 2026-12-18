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
  customisation?: {
    bust?: string;
    waist?: string;
    hips?: string;
    length?: string;
    shoulder?: string;
    note?: string;
  };
};

export type PricedLineView = {
  variantId: string;
  quantity: number;
  unitPrice: number;
  lineSubtotal: number;
  discount: number;
  net: number;
  taxIncluded: number;
  taxRateBps: number;
};

export type CartView = {
  /** Priced, available lines only: what an order would contain. */
  pricedLines: PricedLineView[];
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
