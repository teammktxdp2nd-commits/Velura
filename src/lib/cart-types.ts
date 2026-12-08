/**
 * A cart line is one "pack": a single piece or a bundle offer (e.g. Buy 3).
 * Each piece in the pack has its own variant (color + size), so customers can mix.
 */
export type CartLine = {
  /** Stable client id for the line */
  key: string;
  productId: number;
  /** null = single piece at the product price */
  offerId: number | null;
  /** One variant id per piece in the pack */
  variantIds: number[];
  /** How many of this pack */
  count: number;
};

export type PricedLine = CartLine & {
  productName: string;
  productSlug: string;
  productCode: string;
  image: string;
  label: string;
  gift: string;
  unitPrice: number;
  compareUnit: number;
  lineTotal: number;
  freeShipping: boolean;
  pieces: { variantId: number; sku: string; color: string; colorName: string; size: string; stock: number }[];
  error?: string;
};

export type CartQuote = {
  lines: PricedLine[];
  subtotal: number;
  compareSubtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  freeShipping: boolean;
  /** Amount left to reach free shipping threshold, 0 if reached or disabled */
  freeShipRemaining: number;
  coupon: { code: string; valid: boolean; message: string } | null;
  valid: boolean;
};
