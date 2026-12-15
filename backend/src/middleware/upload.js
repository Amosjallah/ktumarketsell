import multer from 'multer';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Serverless hosts (Vercel/Lambda) mount a read-only filesystem, so only the temp directory is
 * writable there. Uploaded files are not persisted between invocations, which is acceptable for
 * this catalogue; the important part is that the API still boots.
 */
function resolveUploadRoot() {
  if (process.env.VERCEL === '1' || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), 'uploads');
  }
  const configured = process.env.UPLOAD_DIR;
  return configured ? path.resolve(configured) : path.join(__dirname, '../../uploads');
}

const uploadRoot = resolveUploadRoot();

try {
  if (!fs.existsSync(uploadRoot)) fs.mkdirSync(uploadRoot, { recursive: true });
} catch (e) {
  // Never let a read-only filesystem stop the API from loading; only uploads would fail.
  console.warn('[upload] Could not create the upload directory:', e.message);
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadRoot),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /^image\/(jpeg|png|webp|gif)$/i.test(file.mimetype);
    cb(ok ? null : new Error('Only image files allowed'), ok);
  },
});

export function uploadPath(relativeUrl) {
  return relativeUrl?.startsWith('/uploads/') ? relativeUrl : `/uploads/${relativeUrl || ''}`;
}
