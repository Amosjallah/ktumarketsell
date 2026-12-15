import rateLimit from 'express-rate-limit';

const window15m = 15 * 60 * 1000;
const window1h = 60 * 60 * 1000;

/** Broad API throttle — reduces scraping and accidental floods. */
export const apiGeneralLimiter = rateLimit({
  windowMs: window15m,
  max: Number(process.env.RATE_LIMIT_API_MAX || 400),
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests from this network. Please try again later.' },
  skip: (req) => req.method === 'GET' && /\/api\/health\/?(\?.*)?$/.test(req.originalUrl || ''),
});

/** Login & user admin token login — slows password guessing. */
export const authLoginLimiter = rateLimit({
  windowMs: window15m,
  max: Number(process.env.RATE_LIMIT_LOGIN_MAX || 25),
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { message: 'Too many login attempts. Please wait before trying again.' },
});

/** Platform admin dashboard login (separate bucket, stricter). */
export const platformAdminLoginLimiter = rateLimit({
  windowMs: window1h,
  max: Number(process.env.RATE_LIMIT_ADMIN_LOGIN_MAX || 15),
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { message: 'Too many admin login attempts. Please wait before trying again.' },
});

/** Registration — slows fake account creation. */
export const authRegisterLimiter = rateLimit({
  windowMs: window1h,
  max: Number(process.env.RATE_LIMIT_REGISTER_MAX || 8),
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many new accounts from this network. Try again later or contact support.' },
});

/** Checkout session creation — ties to user after auth in route. */
export const checkoutSessionLimiter = rateLimit({
  windowMs: window1h,
  max: Number(process.env.RATE_LIMIT_CHECKOUT_MAX || 40),
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const uid = req.user?._id || '';
    return uid || req.ip || 'unknown';
  },
  message: { message: 'Too many checkout attempts. Please wait and try again.' },
});
