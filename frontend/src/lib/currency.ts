/** Ghana Cedis currency configuration */
export const CURRENCY_SYMBOL = "GH₵";
export const CURRENCY_CODE = "GHS";

/**
 * Formats a numeric price value as Ghana Cedis.
 * e.g. formatPrice(199.99) → "GH₵199.99"
 */
export function formatPrice(amount: number): string {
  return `${CURRENCY_SYMBOL}${amount.toFixed(2)}`;
}
