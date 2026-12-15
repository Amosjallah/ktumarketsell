import { getSupabase } from '../lib/supabase.js';
import { newId } from '../lib/ids.js';

function nowIso() {
  return new Date().toISOString();
}

const LOW_STOCK_THRESHOLD = 20;

/**
 * Send per-vendor order notifications with full customer details.
 * Each vendor receives a notification containing ONLY items from their store,
 * plus the customer's name, phone, email, and shipping address.
 *
 * @param {object} sb - Supabase client
 * @param {string} orderId - The order ID
 * @param {string} orderNumber - The human-readable order tracking ID
 * @param {object} customerInfo - { name, phone, email, shippingLine1, shippingLine2 }
 */
export async function notifyVendorsOfOrder(sb, orderId, orderNumber, customerInfo = {}) {
  try {
    // Fetch all suborders with their line items for this order
    const { data: subOrders } = await sb
      .from('OrderSuborder')
      .select('*, OrderLineItem(*)')
      .eq('orderId', orderId);

    if (!subOrders?.length) return;

    // Fetch the order itself for payment method and shipping info
    const { data: order } = await sb
      .from('Order')
      .select('*')
      .eq('id', orderId)
      .maybeSingle();

    const paymentMethod = order?.paymentProvider || 'pay_on_delivery';
    const currency = order?.currency || 'GHS';
    const custName = customerInfo.name || order?.shippingName || 'Customer';
    const custPhone = customerInfo.phone || order?.shippingPhone || 'N/A';
    const custEmail = customerInfo.email || order?.guestEmail || 'N/A';
    const custAddress = customerInfo.shippingLine1 || order?.shippingLine1 || '';
    const custAddress2 = customerInfo.shippingLine2 || order?.shippingLine2 || '';
    const fullAddress = [custAddress, custAddress2].filter(Boolean).join(', ');

    for (const sub of subOrders) {
      // Find the vendor owner's userId
      const { data: vendor } = await sb
        .from('Vendor')
        .select('userId, storeName')
        .eq('id', sub.vendorId)
        .maybeSingle();

      if (!vendor?.userId) continue;

      const items = sub.OrderLineItem || [];
      const itemLines = items.map((item) => {
        const qty = item.quantity || 1;
        const price = Number(item.unitPrice || 0).toFixed(2);
        const total = Number(item.lineTotal || 0).toFixed(2);
        const variant = item.variantName ? ` (${item.variantName})` : '';
        return `• ${item.title || 'Product'}${variant} — ×${qty} @ GH₵${price} = GH₵${total}`;
      });

      const storeSubtotal = Number(sub.subtotal || 0).toFixed(2);
      const vendorPayout = Number(sub.vendorPayoutTotal || 0).toFixed(2);
      const commissionDeducted = Number(sub.commissionTotal || 0).toFixed(2);

      const message = [
        `🛒 NEW ORDER RECEIVED`,
        ``,
        `📋 Tracking ID: ${orderNumber}`,
        `💳 Payment: ${formatPaymentMethod(paymentMethod)}`,
        ``,
        `👤 CUSTOMER DETAILS:`,
        `   Name: ${custName}`,
        `   Phone: ${custPhone}`,
        `   Email: ${custEmail}`,
        `   Address: ${fullAddress || 'Not provided'}`,
        ``,
        `📦 ITEMS FROM YOUR STORE:`,
        ...itemLines,
        ``,
        `💰 STORE SUMMARY:`,
        `   Store Subtotal: GH₵${storeSubtotal}`,
        `   Platform Fee: GH₵${commissionDeducted}`,
        `   Your Payout: GH₵${vendorPayout}`,
      ].join('\n');

      await sb.from('Notification').insert({
        id: newId(),
        userId: vendor.userId,
        title: `🛒 New Order — ${orderNumber}`,
        body: message,
        type: 'order',
        read: false,
        meta: {
          orderId,
          orderNumber,
          vendorSubtotal: storeSubtotal,
          vendorPayout,
          itemCount: items.length,
          customerName: custName,
          customerPhone: custPhone,
          customerEmail: custEmail,
          customerAddress: fullAddress,
          paymentMethod,
        },
        createdAt: nowIso(),
        updatedAt: nowIso(),
      });
    }
  } catch (err) {
    console.error('[notifyVendorsOfOrder] Error:', err);
  }
}

/**
 * Send notification when customer confirms delivery (escrow released).
 */
export async function notifyVendorDeliveryConfirmed(sb, orderId, orderNumber, vendorId) {
  try {
    const { data: vendor } = await sb
      .from('Vendor')
      .select('userId, storeName')
      .eq('id', vendorId)
      .maybeSingle();

    if (!vendor?.userId) return;

    await sb.from('Notification').insert({
      id: newId(),
      userId: vendor.userId,
      title: `✅ Delivery Confirmed — ${orderNumber}`,
      body: `The customer has confirmed delivery for order ${orderNumber}. Your payout has been released.`,
      type: 'order_status',
      read: false,
      meta: { orderId, orderNumber, status: 'delivered' },
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });
  } catch (err) {
    console.error('[notifyVendorDeliveryConfirmed] Error:', err);
  }
}

/**
 * Send a low stock alert notification to the vendor.
 */
export async function notifyLowStock(sb, vendorId, product) {
  try {
    const { data: vendor } = await sb
      .from('Vendor')
      .select('userId, storeName')
      .eq('id', vendorId)
      .maybeSingle();

    if (!vendor?.userId) return;

    const stock = product.stock ?? 0;
    const title = product.title || 'Product';

    await sb.from('Notification').insert({
      id: newId(),
      userId: vendor.userId,
      title: `⚠️ Low Stock Alert — ${title}`,
      body: `Your product "${title}" has only ${stock} units left in stock (threshold: ${LOW_STOCK_THRESHOLD}). Consider restocking to avoid missing sales.`,
      type: 'low_stock',
      read: false,
      meta: {
        productId: product.id,
        productTitle: title,
        currentStock: stock,
        threshold: LOW_STOCK_THRESHOLD,
      },
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });
  } catch (err) {
    console.error('[notifyLowStock] Error:', err);
  }
}

/**
 * Send an out-of-stock alert notification to the vendor.
 */
export async function notifyOutOfStock(sb, vendorId, product) {
  try {
    const { data: vendor } = await sb
      .from('Vendor')
      .select('userId, storeName')
      .eq('id', vendorId)
      .maybeSingle();

    if (!vendor?.userId) return;

    const title = product.title || 'Product';

    await sb.from('Notification').insert({
      id: newId(),
      userId: vendor.userId,
      title: `🔴 Out of Stock — ${title}`,
      body: `Your product "${title}" is now OUT OF STOCK. It will no longer appear in search results until you restock. Please update your inventory immediately.`,
      type: 'out_of_stock',
      read: false,
      meta: {
        productId: product.id,
        productTitle: title,
        currentStock: 0,
      },
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });
  } catch (err) {
    console.error('[notifyOutOfStock] Error:', err);
  }
}

/**
 * Send stock alerts after an order depletes inventory.
 * Checks each line item's product and sends appropriate notifications.
 */
export async function checkAndNotifyStockAlerts(sb, orderId) {
  try {
    const { data: lineItems } = await sb
      .from('OrderLineItem')
      .select('productId, vendorId, quantity')
      .eq('suborderId', orderId);

    // If called with orderId (the parent order), fetch via suborders
    let items = lineItems;
    if (!items?.length) {
      const { data: subs } = await sb
        .from('OrderSuborder')
        .select('id')
        .eq('orderId', orderId);
      if (subs?.length) {
        const subIds = subs.map((s) => s.id);
        const { data: allItems } = await sb
          .from('OrderLineItem')
          .select('productId, vendorId, quantity')
          .in('suborderId', subIds);
        items = allItems;
      }
    }

    if (!items?.length) return;

    // Deduplicate product checks
    const checked = new Set();
    for (const item of items) {
      if (checked.has(item.productId)) continue;
      checked.add(item.productId);

      const { data: product } = await sb
        .from('Product')
        .select('id, title, stock, vendorId')
        .eq('id', item.productId)
        .maybeSingle();

      if (!product) continue;

      const stock = product.stock ?? 0;
      if (stock === 0) {
        await notifyOutOfStock(sb, product.vendorId, product);
      } else if (stock > 0 && stock < LOW_STOCK_THRESHOLD) {
        await notifyLowStock(sb, product.vendorId, product);
      }
    }
  } catch (err) {
    console.error('[checkAndNotifyStockAlerts] Error:', err);
  }
}

/**
 * Format payment method for display
 */
function formatPaymentMethod(method) {
  const map = {
    cod: 'Pay on Delivery',
    pay_on_delivery: 'Pay on Delivery',
    manual: 'Pay on Delivery',
    paystack: 'Paystack (Online)',
    moolre: 'Moolre (Mobile Money)',
    stripe: 'Stripe (Card)',
  };
  return map[method?.toLowerCase()] || method || 'Unknown';
}
