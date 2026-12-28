import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Request } from 'express';

const SCRYPT_KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function isStrongPassword(password: string): { ok: boolean; error?: string } {
  if (password.length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters long.' };
  }
  if (!/[A-Z]/.test(password)) {
    return { ok: false, error: 'Password must include at least one uppercase letter.' };
  }
  if (!/[a-z]/.test(password)) {
    return { ok: false, error: 'Password must include at least one lowercase letter.' };
  }
  if (!/[0-9]/.test(password)) {
    return { ok: false, error: 'Password must include at least one number.' };
  }
  return { ok: true };
}

export function neutralizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const trimmedStart = raw.replace(/^\s+/, '');
  const needsPrefix =
    trimmedStart.startsWith('=') ||
    trimmedStart.startsWith('+') ||
    trimmedStart.startsWith('-') ||
    trimmedStart.startsWith('@') ||
    raw.startsWith('\t') ||
    raw.startsWith('\r');
  const safe = needsPrefix ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(value);
      } catch {
        cookies[key] = value;
      }
    }
  }
  return cookies;
}

export function isCookieCsrfSafe(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  const requestedWith = req.headers['x-requested-with'];
  if (requestedWith === 'SajiloFix') {
    return true;
  }
  const origin = req.headers.origin;
  if (!origin) return false;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = String(req.headers['x-forwarded-host'] || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const host = String(req.headers.host || '').toLowerCase();
    return Boolean(originHost && (originHost === forwardedHost || originHost === host));
  } catch {
    return false;
  }
}

export function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return proto === 'https';
}

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB

const ALLOWED_IMAGE_TYPES: Record<string, { ext: string; mime: string }> = {
  'image/jpeg': { ext: '.jpg', mime: 'image/jpeg' },
  'image/jpg': { ext: '.jpg', mime: 'image/jpeg' },
  'image/png': { ext: '.png', mime: 'image/png' },
  'image/webp': { ext: '.webp', mime: 'image/webp' },
};

function hasValidMagicBytes(buffer: Buffer, mime: string): boolean {
  if (buffer.length < 12) return false;
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mime === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mime === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

export function saveBase64Image(
  dataUrl: string | null | undefined,
): { ok: true; url: string | null } | { ok: false; error: string } {
  if (!dataUrl || typeof dataUrl !== 'string' || dataUrl.trim() === '') {
    return { ok: true, url: null };
  }

  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return {
      ok: false,
      error: 'Invalid image format. Only JPG, JPEG, PNG, and WEBP files are allowed.',
    };
  }

  const declaredMime = match[1].toLowerCase();
  const base64Payload = match[2];
  const typeInfo = ALLOWED_IMAGE_TYPES[declaredMime];
  if (!typeInfo) {
    return {
      ok: false,
      error: 'Unsupported image type. Please upload a JPG, JPEG, PNG, or WEBP image.',
    };
  }

  const buffer = Buffer.from(base64Payload, 'base64');
  if (buffer.length === 0) {
    return { ok: false, error: 'Uploaded image file is empty.' };
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    return { ok: false, error: 'Image size exceeds the 4 MB limit.' };
  }
  if (!hasValidMagicBytes(buffer, declaredMime)) {
    return {
      ok: false,
      error: 'File content does not match a valid JPG, PNG, or WEBP image.',
    };
  }

  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const filename = `${crypto.randomUUID()}${typeInfo.ext}`;
  const resolvedPath = path.resolve(UPLOADS_DIR, filename);
  if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
    return { ok: false, error: 'Invalid upload destination path.' };
  }

  fs.writeFileSync(resolvedPath, buffer);
  return { ok: true, url: `/api/uploads/${filename}` };
}

export function resolveSafeUploadPath(rawFilename: string): { path: string; mime: string } | null {
  const safeName = path.basename(rawFilename);
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/i.test(safeName)) {
    return null;
  }
  const resolved = path.resolve(UPLOADS_DIR, safeName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }
  const ext = path.extname(safeName).toLowerCase();
  const mime =
    ext === '.jpg' ? 'image/jpeg' : ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : '';
  if (!mime || !fs.existsSync(resolved)) {
    return null;
  }
  return { path: resolved, mime };
}

export function sanitizeImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith('/api/uploads/') || url.startsWith('/src/assets/images/')) {
    return url;
  }
  return null;
}
