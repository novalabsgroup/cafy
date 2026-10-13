// Pure pricing logic shared by the server action and the tests. The browser's
// own idea of a price is only ever used to *detect* a change, never to bill.

export type PricingProduct = {
  id: string;
  name: string;
  image_path: string | null;
  price_minor: number;
  sale_price_minor: number | null;
  is_available: boolean;
};

export type PricingRequestItem = {
  productId: string;
  quantity: number;
  note: string;
  seenUnitPriceMinor?: number;
};

export type PricedLine = {
  key: string;
  productId: string;
  name: string;
  imagePath: string | null;
  quantity: number;
  note: string;
  unitPriceMinor: number;
  originalUnitPriceMinor: number;
  lineTotalMinor: number;
  lineDiscountMinor: number;
};

export type CartIssue =
  | { kind: "removed"; productId: string; name?: string }
  | { kind: "unavailable"; productId: string; name: string }
  | { kind: "price_changed"; productId: string; name: string; fromMinor: number; toMinor: number };

export type PricedCart = {
  lines: PricedLine[];
  issues: CartIssue[];
  itemCount: number;
  subtotalMinor: number; // before discounts
  discountMinor: number;
  totalMinor: number;
};

export function normalizeNote(note: string) {
  return note.trim().replace(/\s+/g, " ");
}

/** Lines with the same product and the same note are one line. */
export function lineKey(productId: string, note: string) {
  return `${productId}::${normalizeNote(note)}`;
}

export function priceCart(
  items: PricingRequestItem[],
  products: Map<string, PricingProduct>,
  maxQuantity = 50,
): PricedCart {
  const lines = new Map<string, PricedLine>();
  const issues: CartIssue[] = [];
  const reported = new Set<string>();

  for (const item of items) {
    const product = products.get(item.productId);

    if (!product) {
      if (!reported.has(item.productId)) issues.push({ kind: "removed", productId: item.productId });
      reported.add(item.productId);
      continue;
    }
    if (!product.is_available) {
      if (!reported.has(product.id)) issues.push({ kind: "unavailable", productId: product.id, name: product.name });
      reported.add(product.id);
      continue;
    }

    const unit = product.sale_price_minor ?? product.price_minor;
    if (
      item.seenUnitPriceMinor !== undefined &&
      item.seenUnitPriceMinor !== unit &&
      !reported.has(product.id)
    ) {
      issues.push({
        kind: "price_changed",
        productId: product.id,
        name: product.name,
        fromMinor: item.seenUnitPriceMinor,
        toMinor: unit,
      });
      reported.add(product.id);
    }

    const note = normalizeNote(item.note);
    const key = lineKey(product.id, note);
    const existing = lines.get(key);
    const quantity = Math.min(maxQuantity, (existing?.quantity ?? 0) + item.quantity);

    lines.set(key, {
      key,
      productId: product.id,
      name: product.name,
      imagePath: product.image_path,
      quantity,
      note,
      unitPriceMinor: unit,
      originalUnitPriceMinor: product.price_minor,
      lineTotalMinor: unit * quantity,
      lineDiscountMinor: (product.price_minor - unit) * quantity,
    });
  }

  const priced = [...lines.values()];
  const subtotalMinor = priced.reduce((s, l) => s + l.originalUnitPriceMinor * l.quantity, 0);
  const totalMinor = priced.reduce((s, l) => s + l.lineTotalMinor, 0);

  return {
    lines: priced,
    issues,
    itemCount: priced.reduce((s, l) => s + l.quantity, 0),
    subtotalMinor,
    discountMinor: subtotalMinor - totalMinor,
    totalMinor,
  };
}
