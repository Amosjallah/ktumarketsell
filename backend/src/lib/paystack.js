import crypto from 'crypto';

/**
 * Paystack Transaction API (server-side secret key).
 * @see https://paystack.com/docs/api/transaction
 */

function getSecret() {
  const k = process.env.PAYSTACK_SECRET_KEY;
  if (!k || k.includes('your_paystack')) return null;
  return k.trim();
}

/**
 * Validate Paystack HMAC SHA-512 webhook signature.
 * @param {Buffer|string|object} rawBody - Raw body buffer or stringified body
 * @param {string} signatureHeader - Value of x-paystack-signature header
 */
export function verifyPaystackSignature(rawBody, signatureHeader) {
  const secret = getSecret();
  if (!secret || !signatureHeader) return false;

  const payload = Buffer.isBuffer(rawBody)
    ? rawBody.toString('utf8')
    : typeof rawBody === 'string'
    ? rawBody
    : JSON.stringify(rawBody || {});

  const hash = crypto.createHmac('sha512', secret).update(payload).digest('hex');
  const hashBuf = Buffer.from(hash, 'utf8');
  const sigBuf = Buffer.from(String(signatureHeader).trim(), 'utf8');

  if (hashBuf.length !== sigBuf.length) return false;
  return crypto.timingSafeEqual(hashBuf, sigBuf);
}

/** Amount in major units → smallest currency unit (kobo / pesewas / cents). */
export function paystackAmountMinor(totalMajor, currencyUpper) {
  const c = (currencyUpper || 'GHS').toUpperCase();
  const zeroDecimal = new Set(['JPY', 'KRW', 'VND']);
  if (zeroDecimal.has(c)) return Math.max(0, Math.round(Number(totalMajor) || 0));
  return Math.max(0, Math.round(Number(totalMajor) * 100));
}

export async function paystackInitialize({ email, amountMinor, currency, reference, metadata, callbackUrl }) {
  const secret = getSecret();
  if (!secret) throw new Error('Paystack is not configured');

  const res = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: email || 'customer@example.com',
      amount: amountMinor,
      currency: (currency || 'GHS').toUpperCase(),
      reference,
      metadata: metadata || {},
      callback_url: callbackUrl,
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.status) {
    throw new Error(json.message || 'Paystack initialize failed');
  }
  const d = json.data;
  if (!d?.authorization_url || !d?.reference) {
    throw new Error('Paystack did not return a checkout URL');
  }
  return { authorizationUrl: d.authorization_url, reference: d.reference, accessCode: d.access_code };
}

export async function paystackVerify(reference) {
  const secret = getSecret();
  if (!secret) throw new Error('Paystack is not configured');

  const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.status) {
    throw new Error(json.message || 'Paystack verify failed');
  }
  const d = json.data;
  if (d.status !== 'success') {
    throw new Error('Payment was not successful');
  }
  return d;
}
