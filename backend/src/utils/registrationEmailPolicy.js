/**
 * Optional university email lock: set ALLOWED_REGISTRATION_EMAIL_DOMAINS=stu.ktu.edu.gh,ktu.edu.gh
 * (comma-separated, case-insensitive). Empty = allow any email that passes isEmail.
 */

function parseDomains() {
  const raw = process.env.ALLOWED_REGISTRATION_EMAIL_DOMAINS || '';
  return raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * @param {string} normalizedEmail lowercased trimmed email
 * @returns {{ ok: true } | { ok: false, message: string }}
 */
export function validateRegistrationEmailDomain(normalizedEmail) {
  const domains = parseDomains();
  if (!domains.length) return { ok: true };

  const at = normalizedEmail.lastIndexOf('@');
  if (at < 1) return { ok: false, message: 'Invalid email' };
  const host = normalizedEmail.slice(at + 1).toLowerCase();

  const allowed = domains.some((d) => host === d || host.endsWith(`.${d}`));
  if (!allowed) {
    return {
      ok: false,
      message: `Registration is restricted to approved email domains (${domains.join(', ')}). Use your official university address.`,
    };
  }
  return { ok: true };
}
