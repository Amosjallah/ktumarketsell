import express from 'express';
import Stripe from 'stripe';
import { getSupabase } from '../lib/supabase.js';
import { newId } from '../lib/ids.js';
import { optionalAuth } from '../middleware/auth.js';
import { formatOrderResponse, normalizeOrder } from '../utils/orderFormat.js';
import { getCommissionPercent } from '../utils/commission.js';
import { buildShippingLine2 } from '../utils/shippingLine2.js';
import { paystackInitialize, paystackVerify, paystackAmountMinor, verifyPaystackSignature } from '../lib/paystack.js';
import { moolreConfigured, moolreGeneratePaymentLink, moolrePaymentSuccess } from '../lib/moolre.js';
import { checkoutSessionLimiter } from '../middleware/rateLimit.js';
import { notifyVendorsOfOrder, checkAndNotifyStockAlerts } from '../utils/notifyVendors.js';

const router = express.Router();
router.use(optionalAuth);

const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';

function nowIso() {
  return new Date().toISOString();
}

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || key.includes('your_stripe')) return null;
  return new Stripe(key);
}

function hasPaystack() {
  const k = process.env.PAYSTACK_SECRET_KEY;
  return Boolean(k && !String(k).includes('your_paystack'));
}

/** Pick gateway: explicit `req.body.gateway`, then CHECKOUT_DEFAULT_GATEWAY, then paystack → moolre → stripe. */
function resolveGateway(requested) {
  const pick = (g) => {
    if (g === 'cod' || g === 'pay_on_delivery') return 'cod';
    if (g === 'stripe' && getStripe()) return 'stripe';
    if (g === 'paystack' && hasPaystack()) return 'paystack';
    if (g === 'moolre' && moolreConfigured()) return 'moolre';
    return null;
  };

  const want = String(requested || '')
    .toLowerCase()
    .trim();
  if (want) {
    const ok = pick(want);
    if (ok) return ok;
    throw new Error(`Payment method "${want}" is not available. Configure keys in backend/.env or pick another option.`);
  }

  const def = String(process.env.CHECKOUT_DEFAULT_GATEWAY || '')
    .toLowerCase()
    .trim();
  if (def) {
    const ok = pick(def);
    if (ok) return ok;
  }
  if (pick('paystack')) return 'paystack';
  if (pick('moolre')) return 'moolre';
  if (pick('stripe')) return 'stripe';
  return 'cod';
}

async function validateCoupon(sb, code, subtotal) {
  if (!code?.trim()) return { discount: 0, coupon: null };
  const c = (
    await sb.from('Coupon').select('*').eq('code', code.trim().toUpperCase()).eq('active', true).maybeSingle()
  ).data;
  if (!c) throw new Error('Invalid coupon');
  if (c.expiresAt && new Date(c.expiresAt) < new Date()) throw new Error('Coupon expired');
  if (c.minOrderAmount && subtotal < c.minOrderAmount) throw new Error('Minimum order amount not met');
  if (c.maxUses != null && c.usesCount >= c.maxUses) throw new Error('Coupon no longer available');

  let discount = 0;
  if (c.discountType === 'percent') {
    discount = (subtotal * c.discountValue) / 100;
    if (c.discountValue > 100) discount = subtotal;
  } else {
    discount = c.discountValue;
  }
  discount = Math.min(discount, subtotal);
  return { discount, coupon: c };
}

export async function buildSubOrdersFromCart(sb, userId, sessionId) {
  let q = sb.from('Cart').select('id');
  if (userId) q = q.eq('userId', userId);
  else q = q.eq('sessionId', sessionId);
  const { data: cart } = await q.maybeSingle();
  if (!cart) return { subOrders: [], subtotal: 0 };

  const { data: cartItems } = await sb.from('CartItem').select('quantity, productId, variantId').eq('cartId', cart.id);
  if (!cartItems?.length) return { subOrders: [], subtotal: 0 };

  const pids = [...new Set(cartItems.map((i) => i.productId))];
  const { data: prows } = await sb.from('Product').select('*, Vendor(*)').in('id', pids);
  const pmap = Object.fromEntries((prows || []).map((p) => [p.id, { ...p, vendor: p.Vendor }]));

  const byVendor = new Map();
  for (const line of cartItems) {
    const p = pmap[line.productId];
    if (!p?.active || !p.vendor || p.vendor.approvalStatus !== 'approved') continue;
    const vid = p.vendorId;
    if (!byVendor.has(vid)) byVendor.set(vid, { vendor: p.vendor, lines: [] });
    byVendor.get(vid).lines.push({ line, product: p });
  }

  const vendorIds = [...byVendor.keys()];
  const { data: vendorDocs } = await sb.from('Vendor').select('*').in('id', vendorIds);
  const vendorMap = Object.fromEntries((vendorDocs || []).map((v) => [v.id, v]));

  const subOrders = [];
  let subtotal = 0;

  for (const [vid, { vendor, lines }] of byVendor) {
    const vDoc = vendorMap[vid] || vendor;
    const commissionPct = getCommissionPercent(vDoc);
    const items = [];

    for (const { line, product } of lines) {
      let unitPrice = product.price;
      let title = product.title;
      let image = product.images?.[0] || '';
      let variantName = null;

      if (line.variantId && Array.isArray(product.variants)) {
        const variant = product.variants.find(v => v.id === line.variantId);
        if (variant) {
          unitPrice = variant.price !== undefined && variant.price !== null && variant.price !== '' ? Number(unitPrice) + Number(variant.price) : unitPrice;
          variantName = `${variant.name}: ${variant.value}`;
          title = `${product.title} - ${variantName}`;
          image = variant.image || image;
        }
      }

      const quantity = line.quantity;
      if (product.stock < quantity) {
        throw new Error(`Insufficient stock for ${product.title}`);
      }
      const lineTotal = unitPrice * quantity;
      const commissionAmount = (lineTotal * commissionPct) / 100;
      const vendorPayout = lineTotal - commissionAmount;
      subtotal += lineTotal;
      items.push({
        product: product.id,
        variantId: line.variantId || null,
        variantName: variantName || '',
        vendor: product.vendorId,
        title,
        image,
        unitPrice,
        quantity,
        lineTotal,
        commissionPercent: commissionPct,
        commissionAmount: Math.round(commissionAmount * 100) / 100,
        vendorPayout: Math.round(vendorPayout * 100) / 100,
      });
    }

    const subtotalVendor = items.reduce((s, i) => s + i.lineTotal, 0);
    const commissionTotal = items.reduce((s, i) => s + i.commissionAmount, 0);
    const vendorPayoutTotal = items.reduce((s, i) => s + i.vendorPayout, 0);

    subOrders.push({
      vendor: vendor.id,
      items,
      subtotal: Math.round(subtotalVendor * 100) / 100,
      commissionTotal: Math.round(commissionTotal * 100) / 100,
      vendorPayoutTotal: Math.round(vendorPayoutTotal * 100) / 100,
      status: 'pending',
    });
  }

  return { subOrders, subtotal };
}

async function fetchOrderFull(sb, orderId) {
  const { data: order, error } = await sb
    .from('Order')
    .select(
      `
      *,
      User(name, email),
      OrderSuborder(
        *,
        OrderLineItem(*)
      )
    `
    )
    .eq('id', orderId)
    .maybeSingle();
  if (error) throw error;
  return normalizeOrder(order);
}

router.post('/create-session', checkoutSessionLimiter, async (req, res) => {
  try {
    const { shippingAddress, couponCode, gateway: gatewayRaw } = req.body;
    const sa = shippingAddress && typeof shippingAddress === 'object' ? shippingAddress : {};
    const line1 = String(sa.line1 || '').trim();
    const line2 = String(sa.line2 || '').trim();
    const name = String(sa.name || '').trim();
    const phone = String(sa.phone || '').trim();
    const altPhone = String(sa.altPhone || '').trim();
    const email = String(sa.email || '').trim();

    if (!name) {
      return res.status(400).json({ message: 'Full name is required' });
    }
    if (!phone) {
      return res.status(400).json({ message: 'Phone number is required' });
    }
    if (!line1) {
      return res.status(400).json({ message: 'Hostel name is required' });
    }
    if (!req.user && !email) {
      return res.status(400).json({ message: 'Email address is required for guest checkout' });
    }

    let gateway;
    try {
      gateway = resolveGateway(gatewayRaw);
    } catch (err) {
      return res.status(400).json({ message: err.message || 'Invalid payment method' });
    }

    const sb = getSupabase();
    const { subOrders, subtotal } = await buildSubOrdersFromCart(sb, req.user?._id, req.headers['x-session-id']);
    if (!subOrders.length) return res.status(400).json({ message: 'Cart is empty or no valid items' });

    let discountTotal = 0;
    let coupon = null;
    if (couponCode) {
      try {
        const v = await validateCoupon(sb, couponCode, subtotal);
        discountTotal = v.discount;
        coupon = v.coupon;
      } catch (e) {
        return res.status(400).json({ message: e.message });
      }
    }

    const shippingTotal = Number(process.env.FLAT_SHIPPING || 0) || 0;
    const total = Math.max(0, Math.round((subtotal - discountTotal + shippingTotal) * 100) / 100);

    const orderNumber = `EM-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7)}`;
    const orderId = newId();
    const ts = nowIso();

    const orderCurrency =
      gateway === 'stripe'
        ? 'usd'
        : gateway === 'manual'
          ? String(process.env.CHECKOUT_CURRENCY || 'usd').toUpperCase()
          : String(
              process.env.PAYSTACK_CURRENCY ||
                process.env.MOOLRE_CURRENCY ||
                process.env.CHECKOUT_CURRENCY ||
                'GHS'
            ).toUpperCase();

    const { error: oe } = await sb.from('Order').insert({
      id: orderId,
      orderNumber,
      userId: req.user?._id || null,
      guestEmail: req.user ? null : email,
      status: 'pending_payment',
      subtotal: Math.round(subtotal * 100) / 100,
      discountTotal: Math.round(discountTotal * 100) / 100,
      shippingTotal,
      total,
      currency: orderCurrency,
      couponCode: coupon ? coupon.code : '',
      shippingName: name || req.user?.name || '',
      shippingLine1: line1,
      shippingLine2: buildShippingLine2(line2, ''),
      shippingCity: 'Campus',
      shippingState: '',
      shippingPostalCode: '00000',
      shippingCountry: 'Ghana',
      shippingPhone: altPhone ? `${phone} (Alt: ${altPhone})` : phone,
      updatedAt: ts,
    });
    if (oe) throw oe;

    // For registered customers: automatically save/update their profile shipping address
    if (req.user?._id) {
      try {
        await sb.from('User').update({
          shippingName: name || req.user.name,
          phone: phone || req.user.phone,
          shippingPhone: phone,
          shippingAltPhone: altPhone || '',
          shippingLine1: line1,
          shippingLine2: line2 || '',
          shippingCity: 'Campus',
          updatedAt: ts,
        }).eq('id', req.user._id);
      } catch (saveErr) {
        console.error('Failed to auto-save customer address:', saveErr);
      }
    }

    for (const so of subOrders) {
      const sid = newId();
      const { error: se } = await sb.from('OrderSuborder').insert({
        id: sid,
        orderId,
        vendorId: so.vendor,
        subtotal: so.subtotal,
        commissionTotal: so.commissionTotal,
        vendorPayoutTotal: so.vendorPayoutTotal,
        status: 'pending',
      });
      if (se) throw se;

      for (const item of so.items) {
        const { error: le } = await sb.from('OrderLineItem').insert({
          id: newId(),
          suborderId: sid,
          productId: item.product,
          variantId: item.variantId || null,
          variantName: item.variantName || '',
          vendorId: item.vendor,
          title: item.title,
          image: item.image,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          lineTotal: item.lineTotal,
          commissionPercent: item.commissionPercent,
          commissionAmount: item.commissionAmount,
          vendorPayout: item.vendorPayout,
        });
        if (le) throw le;
      }
    }

    if (gateway === 'cod' || gateway === 'manual') {
      await finalizeOrderPayment(sb, orderId, coupon?.id ?? null, req.user?._id, { provider: 'manual', sessionId: req.headers['x-session-id'] });

      // Create notification for buyer
      if (req.user?._id) {
        await sb.from('Notification').insert({
          id: newId(),
          userId: req.user._id,
          title: '✅ Pay on Delivery Order Placed',
          body: `Your Pay on Delivery order has been placed successfully. Tracking ID: ${orderNumber}`,
          type: 'order',
          read: false,
          meta: { orderId, orderNumber },
          createdAt: nowIso(),
          updatedAt: nowIso(),
        });
      }

      // Notify each vendor individually with full customer details
      await notifyVendorsOfOrder(sb, orderId, orderNumber, {
        name: name || req.user?.name,
        phone: altPhone ? `${phone} (Alt: ${altPhone})` : phone,
        email: email || req.user?.email,
        shippingLine1: line1,
        shippingLine2: buildShippingLine2(line2, ''),
      });

      // Check and send stock alerts after order
      await checkAndNotifyStockAlerts(sb, orderId);

      return res.json({
        url: `${clientUrl}/checkout/success?order=${encodeURIComponent(orderNumber)}&gateway=cod`,
        demo: true,
        gateway: 'cod',
        orderNumber,
      });
    }

function sanitizePaystackEmail(shippingEmail, userEmail) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  let target = (shippingEmail && shippingEmail.trim()) || (userEmail && userEmail.trim()) || 'customer@ktu-emarket.com';
  
  if (target.endsWith('.local')) {
    target = target.replace(/\.local$/, '.com');
  }
  
  if (!emailRegex.test(target)) {
    target = 'customer@ktu-emarket.com';
  }
  return target;
}

    if (gateway === 'paystack') {
      const amountMinor = paystackAmountMinor(total, orderCurrency);
      if (amountMinor < 50) {
        return res.status(400).json({ message: 'Order total too small for Paystack with this currency' });
      }
      const paystackEmail = sanitizePaystackEmail(email, req.user?.email);
      const init = await paystackInitialize({
        email: paystackEmail,
        amountMinor,
        currency: orderCurrency,
        reference: orderId,
        metadata: { orderId, orderNumber },
        callbackUrl: `${clientUrl}/checkout/success`,
      });
      const { error: pue } = await sb.from('Order').update({ paymentIntentId: init.reference, updatedAt: nowIso() }).eq('id', orderId);
      if (pue) throw pue;
      return res.json({
        url: init.authorizationUrl,
        gateway: 'paystack',
        reference: init.reference,
      });
    }

    if (gateway === 'moolre') {
      const callbackUrl = `${clientUrl}/checkout/success?gateway=moolre&order=${encodeURIComponent(orderNumber)}`;
      const link = await moolreGeneratePaymentLink({ amount: total.toFixed(2), callbackUrl });
      const { error: mue } = await sb.from('Order').update({ paymentIntentId: orderNumber, updatedAt: nowIso() }).eq('id', orderId);
      if (mue) throw mue;
      return res.json({ url: link, gateway: 'moolre' });
    }

    const stripe = getStripe();
    if (!stripe) {
      await finalizeOrderPayment(sb, orderId, coupon?.id ?? null, req.user?._id, { provider: 'manual', sessionId: req.headers['x-session-id'] });
      return res.json({
        url: `${clientUrl}/checkout/success?order=${encodeURIComponent(orderNumber)}&demo=1`,
        demo: true,
        gateway: 'manual',
      });
    }

    const amountCents = Math.max(0, Math.round(total * 100));
    if (amountCents < 50) {
      return res.status(400).json({ message: 'Order total too small for payment' });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `KTU E-MARKET — ${orderNumber}`,
            },
            unit_amount: amountCents,
          },
          quantity: 1,
        },
      ],
      success_url: `${clientUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}&gateway=stripe`,
      cancel_url: `${clientUrl}/cart`,
      customer_email: req.user?.email || email,
      metadata: {
        orderId,
        orderNumber,
      },
    });

    const { error: ue } = await sb.from('Order').update({ stripeSessionId: session.id, updatedAt: nowIso() }).eq('id', orderId);
    if (ue) throw ue;

    res.json({ url: session.url, sessionId: session.id, gateway: 'stripe' });
  } catch (e) {
    console.error(e);
    res.status(400).json({ message: e.message || 'Checkout failed' });
  }
});

export async function finalizeOrderPayment(sb, orderId, couponId, userId, opts = {}) {
  const { error } = await sb.rpc('finalize_order_payment', {
    p_order_id: orderId,
    p_coupon_id: couponId || '',
    p_user_id: userId || null,
    p_provider: opts.provider || 'stripe',
    p_session_id: opts.sessionId || null,
  });
  if (error) throw new Error(error.message || 'Finalize failed');
}

router.get('/payment-options', (_req, res) => {
  res.json({
    stripe: Boolean(getStripe()),
    paystack: hasPaystack(),
    moolre: moolreConfigured(),
    cod: true,
    defaultGateway: String(process.env.CHECKOUT_DEFAULT_GATEWAY || '')
      .toLowerCase()
      .trim() || 'cod',
    currencies: {
      stripe: 'usd',
      paystack: String(process.env.PAYSTACK_CURRENCY || 'GHS').toUpperCase(),
      moolre: String(process.env.MOOLRE_CURRENCY || 'GHS').toUpperCase(),
      cod: String(process.env.CHECKOUT_CURRENCY || 'GHS').toUpperCase(),
    },
  });
});

router.post('/verify-paystack', async (req, res) => {
  try {
    const reference = String(req.body?.reference || req.body?.trxref || '').trim();
    if (!reference) return res.status(400).json({ message: 'reference required' });

    const data = await paystackVerify(reference);
    const meta = data.metadata || {};
    const orderId = String(meta.orderId || meta.order_id || reference).trim();
    if (!orderId) return res.status(400).json({ message: 'Invalid Paystack metadata' });

    const sb = getSupabase();
    const { data: order } = await sb.from('Order').select('*').eq('id', orderId).maybeSingle();
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.userId && order.userId !== req.user?._id) return res.status(403).json({ message: 'Forbidden' });
    if (order.status === 'paid') {
      const full = await fetchOrderFull(sb, order.id);
      return res.json({ order: formatOrderResponse(full), alreadyPaid: true });
    }

    let couponId = null;
    if (order.couponCode) {
      const { data: c } = await sb.from('Coupon').select('id').eq('code', order.couponCode).maybeSingle();
      couponId = c?.id ?? null;
    }

    await finalizeOrderPayment(sb, order.id, couponId, order.userId, { provider: 'paystack', sessionId: req.headers['x-session-id'] });

    // Notify each vendor individually with customer details
    await notifyVendorsOfOrder(sb, order.id, order.orderNumber, {
      name: order.shippingName,
      phone: order.shippingPhone,
      email: order.guestEmail || '',
      shippingLine1: order.shippingLine1,
      shippingLine2: order.shippingLine2,
    });
    await checkAndNotifyStockAlerts(sb, order.id);

    const updated = await fetchOrderFull(sb, order.id);
    res.json({ order: formatOrderResponse(updated) });
  } catch (e) {
    console.error(e);
    res.status(400).json({ message: e.message || 'Paystack verification failed' });
  }
});

router.post('/webhook-paystack', async (req, res) => {
  try {
    const signature = req.headers['x-paystack-signature'];
    const rawBody = req.rawBody || req.body;
    if (!verifyPaystackSignature(rawBody, signature)) {
      return res.status(400).send('Invalid signature');
    }

    const event = req.body;
    if (event?.event === 'charge.success') {
      const data = event.data || {};
      const meta = data.metadata || {};
      const reference = data.reference;
      const orderId = String(meta.orderId || meta.order_id || reference || '').trim();

      if (orderId) {
        const sb = getSupabase();
        const { data: order } = await sb.from('Order').select('*').eq('id', orderId).maybeSingle();
        if (order && order.status !== 'paid') {
          let couponId = null;
          if (order.couponCode) {
            const { data: c } = await sb.from('Coupon').select('id').eq('code', order.couponCode).maybeSingle();
            couponId = c?.id ?? null;
          }
          await finalizeOrderPayment(sb, order.id, couponId, order.userId, { provider: 'paystack' });

          // Notify vendors from webhook
          await notifyVendorsOfOrder(sb, order.id, order.orderNumber, {
            name: order.shippingName,
            phone: order.shippingPhone,
            email: order.guestEmail || '',
            shippingLine1: order.shippingLine1,
            shippingLine2: order.shippingLine2,
          });
          await checkAndNotifyStockAlerts(sb, order.id);
        }
      }
    }

    res.status(200).send('Webhook processed');
  } catch (e) {
    console.error('Paystack webhook error:', e);
    res.status(500).send('Webhook error');
  }
});

router.post('/verify-moolre', async (req, res) => {
  try {
    const orderNumber = String(req.body?.orderNumber || '').trim();
    if (!orderNumber) return res.status(400).json({ message: 'orderNumber required' });

    const sb = getSupabase();
    const { data: order } = await sb.from('Order').select('*').eq('orderNumber', orderNumber).maybeSingle();
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.userId && order.userId !== req.user?._id) return res.status(403).json({ message: 'Forbidden' });
    if (order.status === 'paid') {
      const full = await fetchOrderFull(sb, order.id);
      return res.json({ order: formatOrderResponse(full), alreadyPaid: true });
    }

    const ok = await moolrePaymentSuccess(orderNumber);
    if (!ok) {
      return res.status(400).json({ message: 'Moolre has not marked this payment as successful yet. Try again in a moment.' });
    }

    let couponId = null;
    if (order.couponCode) {
      const { data: c } = await sb.from('Coupon').select('id').eq('code', order.couponCode).maybeSingle();
      couponId = c?.id ?? null;
    }

    await finalizeOrderPayment(sb, order.id, couponId, order.userId, { provider: 'moolre', sessionId: req.headers['x-session-id'] });

    // Notify each vendor individually with customer details
    await notifyVendorsOfOrder(sb, order.id, order.orderNumber, {
      name: order.shippingName,
      phone: order.shippingPhone,
      email: order.guestEmail || '',
      shippingLine1: order.shippingLine1,
      shippingLine2: order.shippingLine2,
    });
    await checkAndNotifyStockAlerts(sb, order.id);

    const updated = await fetchOrderFull(sb, order.id);
    res.json({ order: formatOrderResponse(updated) });
  } catch (e) {
    console.error(e);
    res.status(400).json({ message: e.message || 'Moolre verification failed' });
  }
});

router.post('/verify-session', async (req, res) => {
  try {
    const { sessionId } = req.body;
    const stripe = getStripe();
    if (!stripe || !sessionId) {
      return res.status(400).json({ message: 'Stripe not configured or missing session' });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const orderId = session.metadata?.orderId;
    if (!orderId) return res.status(400).json({ message: 'Invalid session' });

    const sb = getSupabase();
    const { data: order } = await sb.from('Order').select('*').eq('id', orderId).maybeSingle();
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.userId && order.userId !== req.user?._id) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    if (order.status === 'paid') {
      const full = await fetchOrderFull(sb, order.id);
      return res.json({ order: formatOrderResponse(full), alreadyPaid: true });
    }
    if (session.payment_status !== 'paid') {
      return res.status(400).json({ message: 'Payment not completed' });
    }

    let couponId = null;
    if (order.couponCode) {
      const { data: c } = await sb.from('Coupon').select('id').eq('code', order.couponCode).maybeSingle();
      couponId = c?.id ?? null;
    }

    await finalizeOrderPayment(sb, order.id, couponId, order.userId, { provider: 'stripe', sessionId: req.headers['x-session-id'] });

    // Notify each vendor individually with customer details
    await notifyVendorsOfOrder(sb, order.id, order.orderNumber, {
      name: order.shippingName,
      phone: order.shippingPhone,
      email: order.guestEmail || '',
      shippingLine1: order.shippingLine1,
      shippingLine2: order.shippingLine2,
    });
    await checkAndNotifyStockAlerts(sb, order.id);

    const updated = await fetchOrderFull(sb, order.id);
    res.json({ order: formatOrderResponse(updated) });
  } catch (e) {
    console.error(e);
    res.status(400).json({ message: e.message || 'Verification failed' });
  }
});

export default router;
