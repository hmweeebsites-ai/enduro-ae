export const LOW_STOCK_THRESHOLD = 3;

export function hasAvailableStock(p: { in_stock: boolean; stock_quantity: number }) {
  return p.in_stock && p.stock_quantity > 0;
}

export function isLowStock(stockQuantity: number) {
  return stockQuantity > 0 && stockQuantity <= LOW_STOCK_THRESHOLD;
}
