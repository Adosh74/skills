export function stockLabel(stock) {
  const units = stock.sellable ?? stock.available;
  return `${units} in stock`;
}
