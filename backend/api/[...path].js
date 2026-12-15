import app from '../src/index.js';

/**
 * Vercel serverless entry point. Every request under /api is handled by the same Express
 * app, so the existing routes keep working unchanged.
 */
export default function handler(req, res) {
  // Vercel parses JSON bodies before invoking a function. Flag those as parsed so
  // express.json() reuses the parsed body instead of re-reading the consumed stream.
  if (req.body !== undefined && req.body !== null) req._body = true;
  return app(req, res);
}
