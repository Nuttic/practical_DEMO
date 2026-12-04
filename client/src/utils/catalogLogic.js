export function hasOrdersInPreviousMonth(productId, orders = [], today = new Date()) {
  const prevMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const targetYear = prevMonthDate.getFullYear();
  const targetMonth = prevMonthDate.getMonth();

  return (orders || []).some((order) => {
    if (!order?.order_date) {
      return false;
    }

    const orderDate = new Date(order.order_date);
    if (Number.isNaN(orderDate.getTime())) {
      return false;
    }

    const samePrevMonth =
      orderDate.getFullYear() === targetYear &&
      orderDate.getMonth() === targetMonth;

    if (!samePrevMonth) {
      return false;
    }

    return (order.items || []).some(
      (item) => Number(item.product_id) === Number(productId)
    );
  });
}

export function enrichProduct(product, categories = [], orders = [], today = new Date()) {
  const variants = product.variants || [];
  const totalStock = variants.reduce(
    (sum, variant) => sum + Number(variant.quantity || 0),
    0
  );
  const hasPrevOrders = hasOrdersInPreviousMonth(product.id, orders, today);
  const discountPercent = hasPrevOrders ? 0 : 25;
  const discountedPrice = Math.round(
    product.base_price * (1 - discountPercent / 100)
  );
  const category = (categories || []).find(
    (item) => Number(item.id) === Number(product.category_id)
  );

  return {
    ...product,
    categoryName: category ? category.name : "Без категории",
    totalStock,
    stockLabel: totalStock > 5 ? "много" : "мало",
    isLowStock: totalStock <= 3,
    discountPercent,
    discountedPrice,
  };
}