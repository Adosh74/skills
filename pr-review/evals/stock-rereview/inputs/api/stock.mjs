export function stockResponse(item) {
  const sellable = Math.max(1, item.onHand - (item.reserved ?? 0));
  return { available: sellable, sellable };
}
