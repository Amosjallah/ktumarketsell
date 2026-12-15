import express from 'express';
import { getSupabase } from '../lib/supabase.js';
import { optionalAuth } from '../middleware/auth.js';
import { toLegacy } from '../utils/legacy.js';
import { newId } from '../lib/ids.js';

const router = express.Router();

router.get('/debug', async (req, res) => {
  const sb = getSupabase();
  const { data } = await sb.from('CartItem').select('*, Product:productId(*, Vendor(*))').limit(5);
  res.json({ raw: data });
});

router.use(optionalAuth);

function nowIso() {
  return new Date().toISOString();
}

async function getOrCreateCart(sb, userId, sessionId) {
  if (!userId && !sessionId) throw new Error('No session ID provided');

  let userCart = null;
  let sessionCart = null;

  // 1. Fetch any existing carts matching userId or sessionId
  if (userId) {
    const { data } = await sb.from('Cart').select('*').eq('userId', userId).maybeSingle();
    userCart = data;
  }
  if (sessionId) {
    const { data } = await sb.from('Cart').select('*').eq('sessionId', sessionId).maybeSingle();
    sessionCart = data;
  }

  // 2. Handle logged-in user
  if (userId) {
    if (userCart) {
      // Return their saved cart
      return userCart;
    } else {
      // User doesn't have a cart. Adopt session cart if it exists.
      if (sessionCart && !sessionCart.userId) {
        const { data, error } = await sb.from('Cart').update({ userId }).eq('id', sessionCart.id).select('*').single();
        if (error) throw error;
        return data;
      } else {
        // Create new user cart
        const { data, error } = await sb.from('Cart').insert({
          id: newId(),
          userId,
          sessionId: sessionId || null,
          updatedAt: nowIso()
        }).select('*').single();
        if (error) throw error;
        return data;
      }
    }
  }

  // 3. Handle guest (anonymous) user
  if (sessionCart) {
    return sessionCart;
  } else {
    // Create new anonymous cart
    const { data, error } = await sb.from('Cart').insert({
      id: newId(),
      sessionId,
      updatedAt: nowIso()
    }).select('*').single();
    if (error) throw error;
    return data;
  }
}

async function cartPayload(sb, cartId, filterApproved = false) {
  const { data: cart } = await sb.from('Cart').select('*').eq('id', cartId).maybeSingle();
  const { data: rows } = await sb
    .from('CartItem')
    .select('*')
    .eq('cartId', cartId);

  let list = rows || [];
  
  if (list.length > 0) {
    const pids = list.map((r) => r.productId);
    const { data: prods } = await sb
      .from('Product')
      .select('*, Vendor(storeName, slug, approvalStatus)')
      .in('id', pids);
      
    const pMap = {};
    (prods || []).forEach((p) => {
      pMap[p.id] = { ...p, vendor: p.Vendor };
    });
    
    list = list.map((r) => {
      let p = pMap[r.productId] || null;
      if (p && r.variantId && Array.isArray(p.variants)) {
        const variantIds = r.variantId.split(',');
        const selectedVariants = p.variants.filter(v => variantIds.includes(v.id));
        if (selectedVariants.length > 0) {
          const totalAddition = selectedVariants.reduce((sum, v) => sum + (Number(v.price) || 0), 0);
          const firstImageVariant = selectedVariants.find(v => v.image);
          const titleSuffix = selectedVariants.map(v => `${v.name}: ${v.value}`).join(', ');
          
          p = { 
            ...p, 
            price: Number(p.price) + totalAddition,
            images: firstImageVariant ? [firstImageVariant.image, ...(p.images || [])] : p.images,
            title: `${p.title} - ${titleSuffix}`
          };
        }
      }
      return {
        ...r,
        product: p,
      };
    });
  } else {
    list = [];
  }

  let rowsFiltered = list;
  if (filterApproved) {
    rowsFiltered = list.filter((i) => i.product?.vendor?.approvalStatus === 'approved');
  }
  const items = rowsFiltered.map((i) => ({
    ...i,
    product: toLegacy(i.product),
  }));
  return { _id: cart.id, user: cart.userId, items };
}

router.get('/', async (req, res) => {
  try {
    const sb = getSupabase();
    const cart = await getOrCreateCart(sb, req.user?._id, req.headers['x-session-id']);
    const payload = await cartPayload(sb, cart.id, true);
    res.json(payload);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.post('/items', async (req, res) => {
  try {
    const { productId, variantId, quantity = 1 } = req.body;
    if (!productId) return res.status(400).json({ message: 'Invalid product' });

    const sb = getSupabase();
    const { data: product, error: pe } = await sb
      .from('Product')
      .select('*, Vendor(*)')
      .eq('id', productId)
      .maybeSingle();
    if (pe || !product?.active) return res.status(404).json({ message: 'Product not found' });
    const vendor = product.Vendor;
    if (!vendor || vendor.approvalStatus !== 'approved') {
      return res.status(400).json({ message: 'Vendor not available' });
    }
    const qty = Math.max(1, Number(quantity));
    if (product.stock < qty) return res.status(400).json({ message: 'Insufficient stock' });

    const cart = await getOrCreateCart(sb, req.user?._id, req.headers['x-session-id']);
    
    let existingQuery = sb
      .from('CartItem')
      .select('*')
      .eq('cartId', cart.id)
      .eq('productId', productId);
    
    if (variantId) existingQuery = existingQuery.eq('variantId', variantId);
    else existingQuery = existingQuery.eq('variantId', null);

    const { data: existing } = await existingQuery.maybeSingle();

    if (existing) {
      const nextQty = existing.quantity + qty;
      if (product.stock < nextQty) return res.status(400).json({ message: 'Insufficient stock' });
      const { error } = await sb
        .from('CartItem')
        .update({ quantity: nextQty })
        .eq('id', existing.id);
      if (error) throw error;
    } else {
      const { error } = await sb.from('CartItem').insert({
        id: newId(),
        cartId: cart.id,
        productId,
        variantId: variantId || null,
        quantity: qty,
      });
      if (error) throw error;
    }

    res.json(await cartPayload(sb, cart.id, false));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.patch('/items/:itemId', async (req, res) => {
  try {
    const { quantity } = req.body;
    const itemId = req.params.itemId;
    const qty = Math.max(1, Number(quantity));

    const sb = getSupabase();
    const cart = await getOrCreateCart(sb, req.user?._id, req.headers['x-session-id']);
    const { data: line } = await sb
      .from('CartItem')
      .select('*, Product(*)')
      .eq('cartId', cart.id)
      .eq('id', itemId)
      .maybeSingle();

    if (!line) return res.status(404).json({ message: 'Item not in cart' });
    const product = line.Product;
    if (!product?.active) return res.status(404).json({ message: 'Product not found' });
    if (product.stock < qty) return res.status(400).json({ message: 'Insufficient stock' });

    const { error } = await sb.from('CartItem').update({ quantity: qty }).eq('id', line.id);
    if (error) throw error;

    res.json(await cartPayload(sb, cart.id, false));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.delete('/items/:itemId', async (req, res) => {
  try {
    const sb = getSupabase();
    const cart = await getOrCreateCart(sb, req.user?._id, req.headers['x-session-id']);
    await sb.from('CartItem').delete().eq('cartId', cart.id).eq('id', req.params.itemId);
    res.json(await cartPayload(sb, cart.id, false));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.delete('/', async (req, res) => {
  try {
    const sb = getSupabase();
    const cart = await getOrCreateCart(sb, req.user?._id, req.headers['x-session-id']);
    await sb.from('CartItem').delete().eq('cartId', cart.id);
    res.json(await cartPayload(sb, cart.id, false));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

export default router;
