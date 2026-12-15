import express from 'express';
import { getSupabase } from '../lib/supabase.js';
import { protect } from '../middleware/auth.js';
import { toLegacy } from '../utils/legacy.js';

const router = express.Router();

router.use(protect);

function nowIso() {
  return new Date().toISOString();
}

// GET /api/notifications — list all notifications, optional ?type= filter
router.get('/', async (req, res) => {
  const sb = getSupabase();
  let query = sb
    .from('Notification')
    .select('*')
    .eq('userId', req.user._id)
    .order('createdAt', { ascending: false })
    .limit(100);

  // Optional type filter
  const typeFilter = req.query.type;
  if (typeFilter) {
    query = query.eq('type', typeFilter);
  }

  const { data: list, error } = await query;
  if (error) return res.status(500).json({ message: error.message });
  res.json((list || []).map((n) => toLegacy(n)));
});

// GET /api/notifications/unread-count — quick badge count
router.get('/unread-count', async (req, res) => {
  const sb = getSupabase();
  const { data, error } = await sb
    .from('Notification')
    .select('id', { count: 'exact', head: true })
    .eq('userId', req.user._id)
    .eq('read', false);

  if (error) return res.status(500).json({ message: error.message });

  // For mockSupabase which may not support head counts, count data array length
  let count = 0;
  if (typeof data === 'number') {
    count = data;
  } else if (Array.isArray(data)) {
    count = data.length;
  } else {
    // Try fetching all unread and counting
    const { data: unread } = await sb
      .from('Notification')
      .select('id')
      .eq('userId', req.user._id)
      .eq('read', false);
    count = unread?.length || 0;
  }

  res.json({ count });
});

// PATCH /api/notifications/:id/read — mark single as read
router.patch('/:id/read', async (req, res) => {
  const sb = getSupabase();
  const { data: existing } = await sb
    .from('Notification')
    .select('*')
    .eq('id', req.params.id)
    .eq('userId', req.user._id)
    .maybeSingle();
  if (!existing) return res.status(404).json({ message: 'Not found' });
  const { data: n, error } = await sb
    .from('Notification')
    .update({ read: true, updatedAt: nowIso() })
    .eq('id', existing.id)
    .select('*')
    .single();
  if (error) return res.status(500).json({ message: error.message });
  res.json(toLegacy(n));
});

// POST /api/notifications/read-all — mark all as read
router.post('/read-all', async (req, res) => {
  const sb = getSupabase();
  const { error } = await sb
    .from('Notification')
    .update({ read: true, updatedAt: nowIso() })
    .eq('userId', req.user._id);
  if (error) return res.status(500).json({ message: error.message });
  res.json({ ok: true });
});

// DELETE /api/notifications/:id — delete a single notification
router.delete('/:id', async (req, res) => {
  const sb = getSupabase();
  const { data: existing } = await sb
    .from('Notification')
    .select('id')
    .eq('id', req.params.id)
    .eq('userId', req.user._id)
    .maybeSingle();
  if (!existing) return res.status(404).json({ message: 'Not found' });

  const { error } = await sb
    .from('Notification')
    .delete()
    .eq('id', existing.id);
  if (error) return res.status(500).json({ message: error.message });
  res.json({ ok: true });
});

// DELETE /api/notifications/clear-read — delete all read notifications
router.post('/clear-read', async (req, res) => {
  const sb = getSupabase();
  const { error } = await sb
    .from('Notification')
    .delete()
    .eq('userId', req.user._id)
    .eq('read', true);
  if (error) return res.status(500).json({ message: error.message });
  res.json({ ok: true });
});

export default router;
