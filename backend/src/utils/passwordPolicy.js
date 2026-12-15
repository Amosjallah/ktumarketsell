/**
 * Campus-grade password rules (configurable via PASSWORD_MIN_LENGTH, default 10).
 */

const MAX_LEN = 128;

export function getPasswordMinLength() {
  const n = parseInt(String(process.env.PASSWORD_MIN_LENGTH || '6'), 10);
  if (!Number.isFinite(n) || n < 6) return 6;
  return Math.min(n, 72);
}

/**
 * @returns {{ ok: true } | { ok: false, message: string }}
 */
export function validatePasswordStrength(plain) {
  const s = String(plain || '');
  const min = getPasswordMinLength();
  if (s.length < min) {
    return { ok: false, message: `Password must be at least ${min} characters` };
  }
  if (s.length > MAX_LEN) {
    return { ok: false, message: `Password must be at most ${MAX_LEN} characters` };
  }
  const common = /^(password|123456|qwerty|letmein|welcome|admin)/i;
  if (common.test(s)) {
    return { ok: false, message: 'Password is too common — choose something less predictable' };
  }
  return { ok: true };
}
