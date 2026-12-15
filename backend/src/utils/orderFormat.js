import { toLegacy } from './legacy.js';

/** Normalize Supabase embedded keys to the shape formatOrderResponse expects. */
export function normalizeOrder(order) {
  if (!order) return null;
  const user = order.user ?? order.User ?? null;
  const rawSubs = order.suborders ?? order.OrderSuborder ?? [];
  const suborders = rawSubs.map((sub) => {
    const { OrderLineItem, lines, ...subRest } = sub;
    return {
      ...subRest,
      lines: lines ?? OrderLineItem ?? [],
    };
  });
  const { User: _U, OrderSuborder: _OS, suborders: _oldSubs, user: _u, ...rest } = order;
  return { ...rest, user, suborders };
}

/** Shape order + nested suborders/lines like the legacy Order document. */
export function formatOrderResponse(order) {
  order = normalizeOrder(order);
  if (!order) return null;
  const subOrders = (order.suborders || []).map((sub) => {
    const vObj = sub.vendor ?? sub.Vendor;
    const vendorFormatted = typeof vObj === 'object' && vObj !== null ? toLegacy(vObj) : sub.vendorId;
    return {
      id: sub.id,
      vendor: vendorFormatted,
      vendorId: sub.vendorId,
      items: (sub.lines || []).map((line) => ({
        id: line.id,
        product: line.productId,
        vendor: line.vendorId,
        title: line.title,
        productName: line.title,
        image: line.image,
        unitPrice: line.unitPrice,
        price: line.unitPrice,
        quantity: line.quantity,
        lineTotal: line.lineTotal,
        commissionPercent: line.commissionPercent,
        commissionAmount: line.commissionAmount,
        vendorPayout: line.vendorPayout,
      })),
      subtotal: sub.subtotal,
      commissionTotal: sub.commissionTotal,
      vendorPayoutTotal: sub.vendorPayoutTotal,
      status: sub.status,
    };
  });

  const { suborders, userId, user, ...rest } = order;
  const shippingAddress = order.shippingAddress || {
    name: order.shippingName || (user ? user.name : ''),
    email: order.guestEmail || (user ? user.email : ''),
    phone: order.shippingPhone || (user ? user.phone : ''),
    line1: order.shippingLine1 || '',
    line2: order.shippingLine2 || '',
    city: order.shippingCity || 'Campus',
  };

  const base = {
    ...rest,
    user: user || order.user,
    userId,
    subOrders,
    shippingAddress,
  };
  return toLegacy(base);
}
