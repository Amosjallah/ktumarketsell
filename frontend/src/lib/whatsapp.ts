/**
 * WhatsApp Helper Utilities for KTU E-MARKET Store Receipts & Direct Seller Contact.
 */

export function cleanWhatsAppPhone(phone?: string): string {
  if (!phone) return '';
  let cleaned = phone.replace(/[^\d+]/g, '');

  // Convert local Ghana number starting with 0 (e.g., 024XXXXXXX) to 23324XXXXXXX
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    cleaned = '233' + cleaned.slice(1);
  }

  // Remove leading plus
  if (cleaned.startsWith('+')) {
    cleaned = cleaned.slice(1);
  }

  return cleaned;
}

export type WhatsAppReceiptParams = {
  storeName: string;
  whatsappNumber?: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryLocation: string;
  items: Array<{
    title?: string;
    productName?: string;
    quantity: number;
    price?: number;
    unitPrice?: number;
    lineTotal?: number;
  }>;
  subtotal: number;
  currency?: string;
};

export function buildStoreWhatsAppReceiptMessage(params: WhatsAppReceiptParams): string {
  const {
    storeName,
    orderNumber,
    customerName,
    customerPhone,
    deliveryLocation,
    items,
    subtotal,
    currency = 'GH₵',
  } = params;

  const formattedItems = items
    .map((item) => {
      const name = item.productName || item.title || 'Product';
      const qty = item.quantity || 1;
      const unitP = item.price ?? item.unitPrice ?? 0;
      const lineTot = item.lineTotal ?? unitP * qty;
      return `• ${name} (×${qty}) — ${currency}${lineTot.toFixed(2)}`;
    })
    .join('\n');

  return (
    `🛒 *NEW ORDER — PAYMENT ON DELIVERY*\n` +
    `----------------------------------------\n` +
    `📌 *Tracking ID:* #${orderNumber}\n` +
    `🏪 *Store:* ${storeName}\n` +
    `👤 *Customer Name:* ${customerName || 'Customer'}\n` +
    `📞 *Customer Phone:* ${customerPhone || 'N/A'}\n` +
    `📍 *Delivery Location:* ${deliveryLocation || 'Campus Hostel'}\n\n` +
    `📦 *Items Ordered:*\n` +
    `${formattedItems || '• Items'}\n\n` +
    `💰 *Store Total:* ${currency}${subtotal.toFixed(2)}\n` +
    `💳 *Payment Status:* Pay on Delivery (Unpaid)\n` +
    `----------------------------------------\n` +
    `Hello ${storeName}, I just placed this order on KTU E-Market. Please confirm and process for delivery. Thank you!`
  );
}

export function createWhatsAppLink(phone: string, text: string): string {
  const cleanNumber = cleanWhatsAppPhone(phone);
  if (!cleanNumber) return '';
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(text)}`;
}
