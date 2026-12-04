/**
 * Pure pricing rules (no database), so they can be unit tested.
 * PricingService loads the rows and calls `calculateQuote`.
 */

export interface PriceVehicle {
  id: string;
  basePrice: number;
}

export interface PriceProduct {
  id: string;
  slot: string;
  name: string;
  price: number;
  component: string;
  finishes: { id: string; name: string; price: number }[];
}

export interface PricePaint {
  id: string;
  name: string;
  price: number;
}

export interface QuoteInput {
  paint: { id: string; finish?: string };
  selections: Record<string, { productId: string; finishId?: string }>;
}

export interface LineItem {
  slot: string;
  productId?: string;
  name: string;
  finish?: string;
  price: number;
}

export interface QuoteWarning {
  slot: string;
  code: 'preview_only' | 'discontinued';
  message: string;
}

export interface Quote {
  currency: 'INR';
  lineItems: LineItem[];
  total: number;
  warnings: QuoteWarning[];
  priceVersion: number;
}

export class PricingError extends Error {
  constructor(
    readonly code: 'not_found' | 'validation_failed',
    message: string,
    readonly field?: string,
  ) {
    super(message);
  }
}

/**
 * Total = paint + every selected part + its finish extra. The car's own price is not part of the
 * modification total (it is shown separately as `basePrice`).
 */
export function calculateQuote(
  input: QuoteInput,
  data: {
    products: Map<string, PriceProduct>;
    paints: Map<string, PricePaint>;
    /** component -> support on this car's 3D body */
    support: Map<string, string>;
    priceVersion: number;
  },
): Quote {
  const lineItems: LineItem[] = [];
  const warnings: QuoteWarning[] = [];

  const paint = data.paints.get(input.paint.id);
  if (!paint) throw new PricingError('not_found', `Paint ${input.paint.id} not found.`, 'paint.id');
  if (paint.price > 0 || paint.id === 'custom') {
    lineItems.push({ slot: 'paint', name: paint.name, finish: input.paint.finish, price: paint.price });
  }

  for (const [slot, sel] of Object.entries(input.selections)) {
    const product = data.products.get(sel.productId);
    if (!product) throw new PricingError('not_found', `Product ${sel.productId} not found.`, `selections.${slot}`);
    if (product.slot !== slot) {
      throw new PricingError('validation_failed', `${product.name} goes in ${product.slot}, not ${slot}.`, `selections.${slot}`);
    }
    let price = product.price;
    let finishName: string | undefined;
    if (sel.finishId) {
      const finish = product.finishes.find((f) => f.id === sel.finishId);
      if (!finish) throw new PricingError('not_found', `Finish ${sel.finishId} not found.`, `selections.${slot}.finishId`);
      price += finish.price;
      finishName = finish.name;
    }
    lineItems.push({ slot, productId: product.id, name: product.name, finish: finishName, price });

    const support = data.support.get(product.component) ?? 'none';
    if (support === 'none') {
      warnings.push({ slot, code: 'preview_only', message: `${product.name} can only be previewed on this car, not shown in 3D.` });
    }
  }

  const total = lineItems.reduce((sum, li) => sum + li.price, 0);
  return { currency: 'INR', lineItems, total, warnings, priceVersion: data.priceVersion };
}
