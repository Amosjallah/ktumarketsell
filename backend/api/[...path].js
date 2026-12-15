let appPromise;

/**
 * Load the Express app on first request. A static import would crash the whole function
 * before it can answer, and Vercel only reports an opaque FUNCTION_INVOCATION_FAILED page,
 * so the reason the API cannot boot would be invisible. Importing lazily lets us catch it
 * and return the real message instead.
 */
function loadApp() {
  if (!appPromise) appPromise = import('../src/index.js');
  return appPromise;
}

/**
 * Vercel serverless entry point. Every request under /api is handled by the same Express
 * app, so the existing routes keep working unchanged.
 */
export default function handler(req, res) {
  loadApp().then(
    (mod) => {
      // Vercel parses JSON bodies before invoking a function. Flag those as parsed so
      // express.json() reuses the parsed body instead of re-reading the consumed stream.
      if (req.body !== undefined && req.body !== null) req._body = true;
      mod.default(req, res);
    },
    (error) => {
      const err = error || {};
      res.statusCode = 500;
      res.setHeader('content-type', 'application/json');
      res.end(
        JSON.stringify({
          error: 'API failed to initialise',
          code: err.code,
          message: err.message,
          stack: typeof err.stack === 'string' ? err.stack.split('\n').slice(0, 5) : undefined,
        })
      );
    }
  );
}
