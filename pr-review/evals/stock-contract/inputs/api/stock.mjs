export function stockResponse(item) {
  const sellable = Math.max(0, item.onHand - item.reserved);
  return { sellable };
}
