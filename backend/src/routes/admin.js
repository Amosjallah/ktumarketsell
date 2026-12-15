import express from 'express';
import { body, validationResult } from 'express-validator';
import { getSupabase } from '../lib/supabase.js';
import { flushMockDb } from '../lib/mockSupabase.js';
import { protect, allowRoles, hashPassword } from '../middleware/auth.js';
import { toLegacy } from '../utils/legacy.js';
import { formatOrderResponse, normalizeOrder } from '../utils/orderFormat.js';
import { newId } from '../lib/ids.js';
import { performPlatformAdminLogin } from '../lib/platformAdminLogin.js';
import { normalizeAuthEmail } from '../utils/authEmail.js';
import { platformAdminLoginLimiter } from '../middleware/rateLimit.js';

const router = express.Router();

/** Public — must stay above `protect`. Same contract as POST /api/auth/admin/login. */
router.post(
  '/login',
  platformAdminLoginLimiter,
  [body('email').trim().notEmpty().isEmail(), body('password').notEmpty()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const email = normalizeAuthEmail(req.body.email);
    const { password } = req.body;
    const out = await performPlatformAdminLogin(email, password);
    if (!out.ok) return res.status(out.status).json({ message: out.message });
    res.json({ token: out.token, user: out.user });
  }
);

/** Public sync status & database health endpoint */
router.get('/sync-status', async (_req, res) => {
  try {
    const sb = getSupabase();
    flushMockDb();

    const { count: users } = await sb.from('User').select('id', { count: 'exact', head: true });
    const { count: vendors } = await sb.from('Vendor').select('id', { count: 'exact', head: true });
    const { count: products } = await sb.from('Product').select('id', { count: 'exact', head: true });
    const { count: orders } = await sb.from('Order').select('id', { count: 'exact', head: true });

    res.json({
      status: 'synchronized',
      persisted: true,
      counts: { users: users || 0, vendors: vendors || 0, products: products || 0, orders: orders || 0 },
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

router.use(protect, allowRoles('admin'));

function nowIso() {
  return new Date().toISOString();
}

router.get('/analytics', async (_req, res) => {
  const sb = getSupabase();

  const { count: users } = await sb.from('User').select('id', { count: 'exact', head: true });
  const { count: vendors } = await sb
    .from('Vendor')
    .select('id', { count: 'exact', head: true })
    .eq('approvalStatus', 'approved');
  const { count: products } = await sb
    .from('Product')
    .select('id', { count: 'exact', head: true })
    .eq('active', true);
  const { count: ordersCount } = await sb
    .from('Order')
    .select('id', { count: 'exact', head: true })
    .neq('status', 'pending_payment');

  const { data: paidOrders } = await sb
    .from('Order')
    .select('total, OrderSuborder(commissionTotal)')
    .in('status', ['paid', 'processing', 'shipped', 'delivered']);

  let gross = 0;
  let commissionTotal = 0;
  for (const o of paidOrders || []) {
    gross += Number(o.total) || 0;
    const subs = o.OrderSuborder || [];
    for (const s of subs) {
      commissionTotal += Number(s.commissionTotal) || 0;
    }
  }

  res.json({
    users: users ?? 0,
    vendors: vendors ?? 0,
    products: products ?? 0,
    orders: ordersCount ?? 0,
    grossRevenue: Math.round(Number(gross) * 100) / 100,
    platformCommission: Math.round(commissionTotal * 100) / 100,
  });
});

router.get('/vendors', async (_req, res) => {
  const sb = getSupabase();
  const { data: list, error } = await sb
    .from('Vendor')
    .select('*, User(name, email, createdAt, phone)')
    .order('createdAt', { ascending: false });
  if (error) return res.status(500).json({ message: error.message });
  const mapped = (list || []).map((v) => {
    const row = { ...v, user: v.User };
    delete row.User;
    return toLegacy(row);
  });
  res.json(mapped);
});

router.get('/pending-vendors', async (_req, res) => {
  const sb = getSupabase();
  const { data: list, error } = await sb
    .from('Vendor')
    .select('*, User(name, email, createdAt)')
    .eq('approvalStatus', 'pending')
    .order('createdAt', { ascending: false });
  if (error) return res.status(500).json({ message: error.message });
  const mapped = (list || []).map((v) => {
    const row = { ...v, user: v.User };
    delete row.User;
    return toLegacy(row);
  });
  res.json(mapped);
});

router.patch('/vendors/:id', async (req, res) => {
  const { approvalStatus, rejectionReason, commissionOverridePercent } = req.body;
  const sb = getSupabase();
  const { data: v } = await sb.from('Vendor').select('*').eq('id', req.params.id).maybeSingle();
  if (!v) return res.status(404).json({ message: 'Not found' });

  const data = { updatedAt: nowIso() };
  const ts = nowIso();

  if (approvalStatus === 'approved') {
    data.approvalStatus = 'approved';
    data.approvedAt = new Date().toISOString();
    data.rejectionReason = '';
    await sb.from('Notification').insert({
      id: newId(),
      userId: v.userId,
      title: 'Vendor approved',
      body: `${v.storeName} is live on KTU E-MARKET.`,
      type: 'vendor',
      updatedAt: ts,
    });
  } else if (approvalStatus === 'rejected') {
    data.approvalStatus = 'rejected';
    data.rejectionReason = rejectionReason || '';
    await sb.from('Notification').insert({
      id: newId(),
      userId: v.userId,
      title: 'Vendor application update',
      body: rejectionReason || 'Your application needs updates.',
      type: 'vendor',
      updatedAt: ts,
    });
  }
  if (commissionOverridePercent != null) {
    data.commissionOverridePercent = Number(commissionOverridePercent);
  }

  if (Object.keys(data).length <= 1) {
    return res.status(400).json({ message: 'Nothing to update' });
  }

  const { data: updated, error } = await sb.from('Vendor').update(data).eq('id', req.params.id).select('*').single();
  if (error) return res.status(400).json({ message: error.message });
  res.json(toLegacy(updated));
});

router.get('/users', async (_req, res) => {
  const sb = getSupabase();
  const { data: users, error } = await sb
    .from('User')
    .select('id, name, email, role, avatar, phone, createdAt, updatedAt')
    .order('createdAt', { ascending: false })
    .limit(200);
  if (error) return res.status(500).json({ message: error.message });
  res.json((users || []).map((u) => toLegacy(u)));
});

router.post('/users', async (req, res) => {
  const { name, email, password, role = 'customer', phone } = req.body;
  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required' });
  }
  const cleanEmail = normalizeAuthEmail(email);
  const sb = getSupabase();
  const { data: exists } = await sb.from('User').select('id').eq('email', cleanEmail).maybeSingle();
  if (exists) return res.status(400).json({ message: 'A user with this email already exists' });

  const hash = await hashPassword(password);
  const id = newId();
  const ts = nowIso();
  const { data: created, error } = await sb
    .from('User')
    .insert({
      id,
      name: name.trim(),
      email: cleanEmail,
      password: hash,
      role: ['customer', 'vendor', 'admin'].includes(role) ? role : 'customer',
      phone: phone?.trim() || '',
      avatar: '',
      createdAt: ts,
      updatedAt: ts,
    })
    .select('id, name, email, role, avatar, phone, createdAt')
    .single();

  if (error) return res.status(400).json({ message: error.message });
  res.status(201).json(toLegacy(created));
});

router.patch('/users/:id', async (req, res) => {
  const updates = { updatedAt: nowIso() };
  if (req.body.role && ['customer', 'vendor', 'admin'].includes(req.body.role)) {
    updates.role = req.body.role;
  }
  if (req.body.name) updates.name = req.body.name.trim();
  if (req.body.email) updates.email = normalizeAuthEmail(req.body.email);
  if (req.body.phone !== undefined) updates.phone = req.body.phone.trim();
  if (req.body.password && req.body.password.trim()) {
    updates.password = await hashPassword(req.body.password.trim());
  }

  const sb = getSupabase();
  const { data: u, error } = await sb
    .from('User')
    .update(updates)
    .eq('id', req.params.id)
    .select('id, name, email, role, avatar, phone, createdAt')
    .maybeSingle();
  if (error || !u) return res.status(404).json({ message: error?.message || 'User not found' });
  res.json(toLegacy(u));
});

router.delete('/users/:id', async (req, res) => {
  const selfId = (req.user?._id || req.user?.id || '').toString();
  if (req.params.id === selfId) {
    return res.status(400).json({ message: 'Cannot delete yourself' });
  }
  const sb = getSupabase();
  const targetId = req.params.id;
  // Clean up related vendor profile, cart, wishlist
  await sb.from('Vendor').delete().eq('userId', targetId);
  await sb.from('Cart').delete().eq('userId', targetId);
  await sb.from('Wishlist').delete().eq('userId', targetId);
  const { error } = await sb.from('User').delete().eq('id', targetId);
  if (error) return res.status(404).json({ message: error?.message || 'User not found' });
  res.json({ ok: true });
});

router.get('/orders', async (_req, res) => {
  const sb = getSupabase();
  const { data: orders, error } = await sb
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
    .order('createdAt', { ascending: false })
    .limit(100);
  if (error) return res.status(500).json({ message: error.message });
  res.json((orders || []).map((o) => formatOrderResponse(normalizeOrder(o))));
});

router.patch('/orders/:id/status', async (req, res) => {
  const { status } = req.body;
  if (!status) return res.status(400).json({ message: 'Status required' });
  const validStatuses = ['pending_payment', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  const sb = getSupabase();
  const { data: updated, error } = await sb
    .from('Order')
    .update({ status, updatedAt: nowIso() })
    .eq('id', req.params.id)
    .select('*')
    .maybeSingle();
  if (error || !updated) return res.status(404).json({ message: 'Order not found' });
  res.json(toLegacy(updated));
});

router.get('/products', async (_req, res) => {
  const sb = getSupabase();
  const { data: products, error } = await sb
    .from('Product')
    .select('*, Vendor(storeName, slug), Category(name, slug)')
    .order('createdAt', { ascending: false })
    .limit(200);
  if (error) return res.status(500).json({ message: error.message });
  const mapped = (products || []).map((p) => {
    const row = { ...p, vendor: p.Vendor, category: p.Category };
    delete row.Vendor;
    delete row.Category;
    return toLegacy(row);
  });
  res.json(mapped);
});

router.patch('/products/:id/featured', async (req, res) => {
  const sb = getSupabase();
  const { data: p } = await sb.from('Product').select('featured').eq('id', req.params.id).maybeSingle();
  if (!p) return res.status(404).json({ message: 'Product not found' });
  const nextVal = typeof req.body.featured === 'boolean' ? req.body.featured : !p.featured;
  const { data: updated, error } = await sb
    .from('Product')
    .update({ featured: nextVal, updatedAt: nowIso() })
    .eq('id', req.params.id)
    .select('*')
    .single();
  if (error) return res.status(400).json({ message: error.message });
  res.json(toLegacy(updated));
});

router.patch('/products/:id/active', async (req, res) => {
  const sb = getSupabase();
  const { data: p } = await sb.from('Product').select('active').eq('id', req.params.id).maybeSingle();
  if (!p) return res.status(404).json({ message: 'Product not found' });
  const nextVal = typeof req.body.active === 'boolean' ? req.body.active : !p.active;
  const { data: updated, error } = await sb
    .from('Product')
    .update({ active: nextVal, updatedAt: nowIso() })
    .eq('id', req.params.id)
    .select('*')
    .single();
  if (error) return res.status(400).json({ message: error.message });
  res.json(toLegacy(updated));
});

router.patch('/coupons/:id/toggle', async (req, res) => {
  const sb = getSupabase();
  const { data: c } = await sb.from('Coupon').select('active').eq('id', req.params.id).maybeSingle();
  if (!c) return res.status(404).json({ message: 'Coupon not found' });
  const nextVal = typeof req.body.active === 'boolean' ? req.body.active : !c.active;
  const { data: updated, error } = await sb
    .from('Coupon')
    .update({ active: nextVal, updatedAt: nowIso() })
    .eq('id', req.params.id)
    .select('*')
    .single();
  if (error) return res.status(400).json({ message: error.message });
  res.json(toLegacy(updated));
});

router.delete('/products/:id', async (req, res) => {
  const sb = getSupabase();
  const { error } = await sb.from('Product').delete().eq('id', req.params.id);
  if (error) return res.status(404).json({ message: 'Not found' });
  res.json({ ok: true });
});

router.delete('/categories/:id', async (req, res) => {
  const sb = getSupabase();
  const { error } = await sb.from('Category').delete().eq('id', req.params.id);
  if (error) return res.status(404).json({ message: 'Not found' });
  res.json({ ok: true });
});

export default router;
