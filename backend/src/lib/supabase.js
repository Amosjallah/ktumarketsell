import { createClient } from '@supabase/supabase-js';
import { getMockSupabase } from './mockSupabase.js';

let _client;

/** Supabase client expects project root only; a trailing /rest/v1 breaks requests (PostgREST PGRST125). */
export function normalizeSupabaseUrl(raw) {
  if (!raw || typeof raw !== 'string') return raw;
  let u = raw.trim().replace(/^["']|["']$/g, '');
  u = u.replace(/\/+$/, '');
  u = u.replace(/\/rest\/v1\/?$/i, '');
  u = u.replace(/\/+$/, '');
  return u;
}

export function getSupabase() {
  const url = normalizeSupabaseUrl(process.env.SUPABASE_URL);
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const mockRequested =
    process.env.USE_MOCK_DB === 'true' || url === 'https://xmjtsqqgakraamairtwd.supabase.co';
  // A deployment without Supabase credentials has no database to talk to, so serve the bundled
  // mock data instead of throwing. Throwing left the live storefront with nothing to display.
  if (mockRequested || !url || !key) {
    if (!mockRequested) {
      console.warn('[api] No Supabase credentials configured - using the bundled mock database.');
    }
    return getMockSupabase();
  }
  if (!_client) {
    _client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return _client;
}
