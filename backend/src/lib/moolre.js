/**
 * Moolre hosted payment link + status (public key + API user).
 * @see https://docs.moolre.com/ai/generate-payment-link.md
 * @see https://docs.moolre.com/ai/payment-status.md
 */

const MOOLRE_API = 'https://api.moolre.com/open/transact';

function headers() {
  const user = process.env.MOOLRE_API_USER?.trim();
  const pub = process.env.MOOLRE_API_PUBKEY?.trim();
  if (!user || !pub || pub.includes('your_moolre')) return null;
  return {
    'Content-Type': 'application/json',
    'X-API-USER': user,
    'X-API-PUBKEY': pub,
  };
}

export function moolreConfigured() {
  return Boolean(headers());
}

/**
 * Returns hosted payment page URL (string).
 */
export async function moolreGeneratePaymentLink({ amount, callbackUrl }) {
  const h = headers();
  if (!h) throw new Error('Moolre is not configured');

  const res = await fetch(`${MOOLRE_API}/payment`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({
      type: 1,
      amount: String(amount),
      callback: callbackUrl,
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || Number(json.status) !== 1 || !json.data?.link) {
    const msg = json.message || json.msg || JSON.stringify(json) || 'Moolre link failed';
    throw new Error(typeof msg === 'string' ? msg : 'Moolre link failed');
  }
  return String(json.data.link);
}

/**
 * @param {string} externalRef — we use order `orderNumber` as external reference.
 * @returns {boolean} true if paid / successful
 */
export async function moolrePaymentSuccess(externalRef) {
  const h = headers();
  if (!h) throw new Error('Moolre is not configured');

  const res = await fetch(`${MOOLRE_API}/status`, {
    method: 'POST',
    headers: h,
    body: JSON.stringify({
      type: 1,
      idtype: 'externalref',
      id: String(externalRef),
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || Number(json.status) !== 1) {
    const msg = json.message || json.msg || 'Moolre status failed';
    throw new Error(typeof msg === 'string' ? msg : 'Moolre status failed');
  }
  const tx = json.data?.txstatus;
  return Number(tx) === 1;
}
