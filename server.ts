import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import type { SQLInputValue } from 'node:sqlite';
import { createServer as createViteServer } from 'vite';
import { db, generateNextComplaintCode, initializeDatabase } from './server/db.ts';
import {
  generateSessionToken,
  hashPassword,
  hashToken,
  isCookieCsrfSafe,
  isHttpsRequest,
  isStrongPassword,
  neutralizeCsvCell,
  parseCookieHeader,
  resolveSafeUploadPath,
  sanitizeImageUrl,
  saveBase64Image,
  verifyPassword,
} from './server/security.ts';
import {
  adminUpdateComplaintSchema,
  changePasswordSchema,
  contactSchema,
  createComplaintSchema,
  createStaffSchema,
  loginSchema,
  registerSchema,
  staffUpdateComplaintSchema,
  updateProfileSchema,
  updateStaffSchema,
} from './server/validation.ts';
import type { ComplaintStatus, UserRole } from './src/types.ts';

initializeDatabase();

const SESSION_COOKIE_NAME = 'sajilofix_session';

interface AuthenticatedUser {
  id: number;
  fullName: string;
  username: string;
  email: string;
  phone: string;
  address: string;
  role: UserRole;
  department: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface AuthRequest extends Request {
  user?: AuthenticatedUser;
  authViaCookie?: boolean;
  sessionTokenHash?: string;
}

function mapUserRow(row: Record<string, unknown>): AuthenticatedUser {
  return {
    id: Number(row.id),
    fullName: String(row.full_name),
    username: String(row.username),
    email: String(row.email),
    phone: String(row.phone ?? ''),
    address: String(row.address ?? ''),
    role: row.role as UserRole,
    department: row.department ? String(row.department) : null,
    isActive: Number(row.is_active) === 1,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapComplaintRow(row: Record<string, unknown>, includePrivateReporter: boolean) {
  const base = {
    id: Number(row.id),
    complaintCode: String(row.complaint_code),
    title: String(row.title),
    description: String(row.description),
    categoryId: Number(row.category_id),
    categoryName: String(row.category_name),
    categorySlug: String(row.category_slug),
    location: String(row.location),
    latitude: row.latitude !== null && row.latitude !== undefined ? Number(row.latitude) : null,
    longitude: row.longitude !== null && row.longitude !== undefined ? Number(row.longitude) : null,
    priority: String(row.priority),
    status: String(row.status) as ComplaintStatus,
    isPublic: Number(row.is_public) === 1,
    photoUrl: sanitizeImageUrl(row.photo_url ? String(row.photo_url) : null),
    resolutionPhotoUrl: sanitizeImageUrl(row.resolution_photo_url ? String(row.resolution_photo_url) : null),
    reporterName: String(row.reporter_name),
    assignedStaffId:
      row.assigned_staff_id !== null && row.assigned_staff_id !== undefined
        ? Number(row.assigned_staff_id)
        : null,
    assignedStaffName: row.assigned_staff_name ? String(row.assigned_staff_name) : null,
    assignedStaffDepartment: row.assigned_staff_department ? String(row.assigned_staff_department) : null,
    adminRemarks: row.admin_remarks ? String(row.admin_remarks) : null,
    resolutionRemarks: row.resolution_remarks ? String(row.resolution_remarks) : null,
    rejectionReason: row.rejection_reason ? String(row.rejection_reason) : null,
    incidentAt: String(row.incident_at),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };

  if (includePrivateReporter) {
    return {
      ...base,
      reporterId: Number(row.reporter_id),
      reporterEmail: String(row.reporter_email ?? ''),
      reporterPhone: String(row.reporter_phone ?? ''),
    };
  }
  return base;
}

const COMPLAINT_SELECT = `
  SELECT
    c.*,
    cat.name AS category_name,
    cat.slug AS category_slug,
    rep.full_name AS reporter_name,
    rep.email AS reporter_email,
    rep.phone AS reporter_phone,
    st.full_name AS assigned_staff_name,
    st.department AS assigned_staff_department
  FROM complaints c
  INNER JOIN categories cat ON cat.id = c.category_id
  INNER JOIN users rep ON rep.id = c.reporter_id
  LEFT JOIN users st ON st.id = c.assigned_staff_id
`;

function createNotification(userId: number, complaintId: number | null, title: string, message: string): void {
  db.prepare(`
    INSERT INTO notifications (user_id, complaint_id, title, message, is_read, created_at)
    VALUES (?, ?, ?, ?, 0, ?)
  `).run(userId, complaintId, title, message, new Date().toISOString());
}

function addStatusHistory(
  complaintId: number,
  changedBy: number,
  oldStatus: string | null,
  newStatus: ComplaintStatus,
  remarks: string | null,
): void {
  db.prepare(`
    INSERT INTO complaint_status_history (complaint_id, changed_by, old_status, new_status, remarks, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(complaintId, changedBy, oldStatus, newStatus, remarks, new Date().toISOString());
}

function emitSessionCookie(res: Response, req: Request, token: string, maxAgeSeconds: number): void {
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttpsRequest(req)) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(res: Response, req: Request): void {
  const attrs = [`${SESSION_COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isHttpsRequest(req)) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function extractSession(req: Request): { token: string; viaCookie: boolean } | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, viaCookie: false };
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    return { token: cookieToken, viaCookie: true };
  }
  return null;
}

function attachUser(req: AuthRequest, _res: Response, next: NextFunction): void {
  const extracted = extractSession(req);
  if (!extracted) {
    next();
    return;
  }
  const tokenHash = hashToken(extracted.token);
  const row = db
    .prepare(`
      SELECT u.*, s.expires_at
      FROM sessions s
      INNER JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?
    `)
    .get(tokenHash) as Record<string, unknown> | undefined;

  if (!row) {
    next();
    return;
  }

  const expiresAt = Date.parse(String(row.expires_at));
  if (Number.isNaN(expiresAt) || expiresAt < Date.now() || Number(row.is_active) !== 1) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    next();
    return;
  }

  req.user = mapUserRow(row);
  req.authViaCookie = extracted.viaCookie;
  req.sessionTokenHash = tokenHash;
  next();
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
    return;
  }
  if (req.authViaCookie && !isCookieCsrfSafe(req)) {
    res.status(403).json({ error: 'Request origin could not be verified.' });
    return;
  }
  next();
}

function requireRole(...allowed: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (req.authViaCookie && !isCookieCsrfSafe(req)) {
      res.status(403).json({ error: 'Request origin could not be verified.' });
      return;
    }
    if (!allowed.includes(req.user.role)) {
      res.status(403).json({ error: 'You do not have permission to access this resource.' });
      return;
    }
    next();
  };
}

function firstZodError(issues: Array<{ path: PropertyKey[]; message: string }>): {
  error: string;
  fieldErrors: Record<string, string>;
} {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.length > 0 ? String(issue.path[0]) : 'form';
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return {
    error: issues[0]?.message || 'Please check the form fields and try again.',
    fieldErrors,
  };
}

function buildComplaintFilters(query: Request['query'], alias = 'c') {
  const clauses: string[] = [];
  const params: SQLInputValue[] = [];

  const search = typeof query.search === 'string' ? query.search.trim() : '';
  if (search) {
    const like = `%${search}%`;
    clauses.push(`(${alias}.complaint_code LIKE ? OR ${alias}.title LIKE ? OR ${alias}.location LIKE ?)`);
    params.push(like, like, like);
  }

  const category = typeof query.category === 'string' ? query.category.trim() : '';
  if (category && category !== 'all') {
    if (/^\d+$/.test(category)) {
      clauses.push(`${alias}.category_id = ?`);
      params.push(Number(category));
    } else {
      clauses.push(`cat.slug = ?`);
      params.push(category);
    }
  }

  const status = typeof query.status === 'string' ? query.status.trim() : '';
  if (status && status !== 'all') {
    clauses.push(`${alias}.status = ?`);
    params.push(status);
  }

  const priority = typeof query.priority === 'string' ? query.priority.trim() : '';
  if (priority && priority !== 'all') {
    clauses.push(`${alias}.priority = ?`);
    params.push(priority);
  }

  const location = typeof query.location === 'string' ? query.location.trim() : '';
  if (location) {
    clauses.push(`${alias}.location LIKE ?`);
    params.push(`%${location}%`);
  }

  const dateFrom = typeof query.dateFrom === 'string' ? query.dateFrom.trim() : '';
  if (dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
    clauses.push(`substr(${alias}.created_at, 1, 10) >= ?`);
    params.push(dateFrom);
  }

  const dateTo = typeof query.dateTo === 'string' ? query.dateTo.trim() : '';
  if (dateTo && /^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
    clauses.push(`substr(${alias}.created_at, 1, 10) <= ?`);
    params.push(dateTo);
  }

  return { clauses, params };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Baseline security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '8mb' }));
  app.use(attachUser);

  // Serve uploaded images safely with path confinement
  app.get('/api/uploads/:filename', (req, res) => {
    const resolved = resolveSafeUploadPath(req.params.filename);
    if (!resolved) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }
    res.setHeader('Content-Type', resolved.mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    fs.createReadStream(resolved.path).pipe(res);
  });

  // ==========================
  // PUBLIC ENDPOINTS
  // ==========================

  app.get('/api/public/stats', (_req, res) => {
    const totals = db
      .prepare(`
        SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
          SUM(CASE WHEN status IN ('Assigned', 'In Progress', 'Reviewed') THEN 1 ELSE 0 END) AS in_progress,
          SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending
        FROM complaints
        WHERE is_public = 1
      `)
      .get() as { total: number; resolved: number; in_progress: number; pending: number };

    const communitiesRow = db
      .prepare(`SELECT COUNT(DISTINCT substr(location, 1, 12)) AS cnt FROM complaints`)
      .get() as { cnt: number };

    const resolvedRows = db
      .prepare(`SELECT created_at, updated_at FROM complaints WHERE status = 'Resolved'`)
      .all() as Array<{ created_at: string; updated_at: string }>;

    let avgDays = 4.2;
    if (resolvedRows.length > 0) {
      const sumDays = resolvedRows.reduce((acc, r) => {
        const diff = (Date.parse(r.updated_at) - Date.parse(r.created_at)) / 86400000;
        return acc + Math.max(0.5, diff);
      }, 0);
      avgDays = Number((sumDays / resolvedRows.length).toFixed(1));
    }

    const total = Number(totals.total || 0);
    const resolved = Number(totals.resolved || 0);

    res.json({
      totalComplaints: total,
      resolvedComplaints: resolved,
      inProgressComplaints: Number(totals.in_progress || 0),
      pendingComplaints: Number(totals.pending || 0),
      resolutionRate: total > 0 ? Math.round((resolved / total) * 100) : 0,
      activeCommunities: Math.max(1, Number(communitiesRow.cnt || 0)),
      avgResolutionDays: avgDays,
    });
  });

  app.get('/api/categories', (_req, res) => {
    const rows = db
      .prepare(`
        SELECT
          cat.id, cat.name, cat.slug, cat.description, cat.icon_name,
          SUM(CASE WHEN c.is_public = 1 THEN 1 ELSE 0 END) AS total_complaints
        FROM categories cat
        LEFT JOIN complaints c ON c.category_id = cat.id
        GROUP BY cat.id
        ORDER BY cat.id ASC
      `)
      .all() as Array<Record<string, unknown>>;

    res.json({
      categories: rows.map((r) => ({
        id: Number(r.id),
        name: String(r.name),
        slug: String(r.slug),
        description: String(r.description),
        iconName: String(r.icon_name),
        totalComplaints: Number(r.total_complaints || 0),
      })),
    });
  });

  app.get('/api/public/complaints', (req, res) => {
    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const pageSize = Math.min(24, Math.max(1, Number.parseInt(String(req.query.pageSize || '8'), 10) || 8));
    const offset = (page - 1) * pageSize;

    const { clauses, params } = buildComplaintFilters(req.query, 'c');
    clauses.unshift('c.is_public = 1');
    const whereSql = `WHERE ${clauses.join(' AND ')}`;

    const countRow = db
      .prepare(`
        SELECT COUNT(*) AS cnt
        FROM complaints c
        INNER JOIN categories cat ON cat.id = c.category_id
        ${whereSql}
      `)
      .get(...params) as { cnt: number };

    const rows = db
      .prepare(`${COMPLAINT_SELECT} ${whereSql} ORDER BY c.created_at DESC LIMIT ? OFFSET ?`)
      .all(...params, pageSize, offset);

    res.json({
      items: rows.map((r) => mapComplaintRow(r, false)),
      total: Number(countRow.cnt || 0),
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(Number(countRow.cnt || 0) / pageSize)),
    });
  });

  app.get('/api/public/complaints/:idOrCode', (req, res) => {
    const key = req.params.idOrCode.trim();
    const isNum = /^\d+$/.test(key);
    const row = db
      .prepare(`${COMPLAINT_SELECT} WHERE ${isNum ? 'c.id = ?' : 'UPPER(c.complaint_code) = UPPER(?)'}`)
      .get(isNum ? Number(key) : key) as Record<string, unknown> | undefined;

    if (!row) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }

    const authReq = req as AuthRequest;
    const isOwner = authReq.user && Number(row.reporter_id) === authReq.user.id;
    const isAssignedStaff = authReq.user && Number(row.assigned_staff_id) === authReq.user.id;
    const isAdmin = authReq.user?.role === 'admin';

    if (Number(row.is_public) !== 1 && !isOwner && !isAssignedStaff && !isAdmin) {
      res.status(403).json({ error: 'This complaint record is private.' });
      return;
    }

    const includePrivate = Boolean(isOwner || isAssignedStaff || isAdmin);
    const complaintId = Number(row.id);

    const historyRows = db
      .prepare(`
        SELECT h.id, h.old_status, h.new_status, h.remarks, h.created_at, u.full_name, u.role
        FROM complaint_status_history h
        INNER JOIN users u ON u.id = h.changed_by
        WHERE h.complaint_id = ?
        ORDER BY h.created_at ASC, h.id ASC
      `)
      .all(complaintId) as Array<Record<string, unknown>>;

    const assignmentRows = includePrivate
      ? (db
          .prepare(`
            SELECT a.id, a.staff_id, st.full_name AS staff_name, st.department AS staff_department,
                   ab.full_name AS assigned_by_name, a.note, a.assigned_at
            FROM complaint_assignments a
            INNER JOIN users st ON st.id = a.staff_id
            INNER JOIN users ab ON ab.id = a.assigned_by
            WHERE a.complaint_id = ?
            ORDER BY a.assigned_at DESC
          `)
          .all(complaintId) as Array<Record<string, unknown>>)
      : [];

    res.json({
      complaint: {
        ...mapComplaintRow(row, includePrivate),
        history: historyRows.map((h) => ({
          id: Number(h.id),
          oldStatus: h.old_status ? String(h.old_status) : null,
          newStatus: String(h.new_status) as ComplaintStatus,
          remarks: h.remarks ? String(h.remarks) : null,
          changedByName: String(h.full_name),
          changedByRole: String(h.role) as UserRole,
          createdAt: String(h.created_at),
        })),
        assignments: assignmentRows.map((a) => ({
          id: Number(a.id),
          staffId: Number(a.staff_id),
          staffName: String(a.staff_name),
          staffDepartment: a.staff_department ? String(a.staff_department) : null,
          assignedByName: String(a.assigned_by_name),
          note: a.note ? String(a.note) : null,
          assignedAt: String(a.assigned_at),
        })),
      },
    });
  });

  app.post('/api/contact', (req, res) => {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(firstZodError(parsed.error.issues));
      return;
    }
    const { name, email, subject, message } = parsed.data;
    const now = new Date().toISOString();
    const result = db
      .prepare(`
        INSERT INTO contact_messages (name, email, subject, message, is_read, created_at)
        VALUES (?, ?, ?, ?, 0, ?)
      `)
      .run(name, email, subject, message, now);

    const admins = db.prepare(`SELECT id FROM users WHERE role = 'admin' AND is_active = 1`).all() as Array<{ id: number }>;
    for (const adm of admins) {
      createNotification(adm.id, null, 'New contact inquiry', `${name} sent a message: "${subject}".`);
    }

    res.status(201).json({
      id: Number(result.lastInsertRowid),
      message: 'Your message has been sent. Our team will respond soon.',
    });
  });

  // ==========================
  // AUTHENTICATION ENDPOINTS
  // ==========================

  app.post('/api/auth/register', (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(firstZodError(parsed.error.issues));
      return;
    }

    const { fullName, username, email, phone, address, password } = parsed.data;
    const pwCheck = isStrongPassword(password);
    if (!pwCheck.ok) {
      res.status(400).json({ error: pwCheck.error, fieldErrors: { password: pwCheck.error! } });
      return;
    }

    const existingUsername = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existingUsername) {
      res.status(409).json({
        error: 'That username is already registered.',
        fieldErrors: { username: 'This username is already taken.' },
      });
      return;
    }

    const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingEmail) {
      res.status(409).json({
        error: 'That email address is already registered.',
        fieldErrors: { email: 'An account with this email already exists.' },
      });
      return;
    }

    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);
    const result = db
      .prepare(`
        INSERT INTO users (full_name, username, email, phone, address, role, department, is_active, password_hash, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 'citizen', NULL, 1, ?, ?, ?)
      `)
      .run(fullName, username, email.toLowerCase(), phone, address, passwordHash, now, now);

    const userId = Number(result.lastInsertRowid);
    const token = generateSessionToken();
    const maxAgeSeconds = 7 * 86400;
    const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000).toISOString();

    db.prepare(`INSERT INTO sessions (user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?)`).run(
      userId,
      hashToken(token),
      expiresAt,
      now,
    );

    createNotification(
      userId,
      null,
      'Welcome to SajiloFix',
      'Your citizen account is ready. You can now submit and track community problem reports.',
    );

    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
    emitSessionCookie(res, req, token, maxAgeSeconds);

    res.status(201).json({
      token,
      user: mapUserRow(userRow),
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(firstZodError(parsed.error.issues));
      return;
    }

    const { identifier, password, rememberMe } = parsed.data;
    const row = db
      .prepare(`SELECT * FROM users WHERE username = ? OR email = ? LIMIT 1`)
      .get(identifier, identifier) as Record<string, unknown> | undefined;

    if (!row || !verifyPassword(password, String(row.password_hash))) {
      res.status(401).json({ error: 'Invalid username/email or password.' });
      return;
    }

    if (Number(row.is_active) !== 1) {
      res.status(403).json({
        error: 'This account has been deactivated. Please contact the administrator.',
      });
      return;
    }

    const userId = Number(row.id);
    const token = generateSessionToken();
    const maxAgeSeconds = (rememberMe ? 30 : 7) * 86400;
    const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000).toISOString();

    db.prepare(`INSERT INTO sessions (user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?)`).run(
      userId,
      hashToken(token),
      expiresAt,
      new Date().toISOString(),
    );

    emitSessionCookie(res, req, token, maxAgeSeconds);
    res.json({
      token,
      user: mapUserRow(row),
    });
  });

  app.post('/api/auth/logout', (req: AuthRequest, res) => {
    if (req.sessionTokenHash) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.sessionTokenHash);
    }
    clearSessionCookie(res, req);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req: AuthRequest, res) => {
    if (!req.user) {
      res.json({ user: null, unreadNotifications: 0 });
      return;
    }
    const notifRow = db
      .prepare('SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND is_read = 0')
      .get(req.user.id) as { cnt: number };
    res.json({
      user: req.user,
      unreadNotifications: Number(notifRow.cnt || 0),
    });
  });

  app.put('/api/auth/profile', requireAuth, (req: AuthRequest, res) => {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(firstZodError(parsed.error.issues));
      return;
    }
    const now = new Date().toISOString();
    db.prepare(`UPDATE users SET full_name = ?, phone = ?, address = ?, updated_at = ? WHERE id = ?`).run(
      parsed.data.fullName,
      parsed.data.phone,
      parsed.data.address,
      now,
      req.user!.id,
    );
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as Record<string, unknown>;
    res.json({ user: mapUserRow(updated), message: 'Profile updated successfully.' });
  });

  app.put('/api/auth/password', requireAuth, (req: AuthRequest, res) => {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(firstZodError(parsed.error.issues));
      return;
    }
    const pwCheck = isStrongPassword(parsed.data.newPassword);
    if (!pwCheck.ok) {
      res.status(400).json({ error: pwCheck.error, fieldErrors: { newPassword: pwCheck.error! } });
      return;
    }

    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user!.id) as {
      password_hash: string;
    };
    if (!verifyPassword(parsed.data.currentPassword, row.password_hash)) {
      res.status(400).json({
        error: 'Current password is incorrect.',
        fieldErrors: { currentPassword: 'Current password is incorrect.' },
      });
      return;
    }

    db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
      hashPassword(parsed.data.newPassword),
      new Date().toISOString(),
      req.user!.id,
    );
    // Invalidate other sessions for this user
    if (req.sessionTokenHash) {
      db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(
        req.user!.id,
        req.sessionTokenHash,
      );
    }

    res.json({ message: 'Password changed successfully.' });
  });

  // ==========================
  // NOTIFICATIONS
  // ==========================

  app.get('/api/notifications', requireAuth, (req: AuthRequest, res) => {
    const rows = db
      .prepare(`
        SELECT n.*, c.complaint_code
        FROM notifications n
        LEFT JOIN complaints c ON c.id = n.complaint_id
        WHERE n.user_id = ?
        ORDER BY n.created_at DESC, n.id DESC
        LIMIT 60
      `)
      .all(req.user!.id) as Array<Record<string, unknown>>;

    const unreadCount = rows.filter((r) => Number(r.is_read) === 0).length;

    res.json({
      notifications: rows.map((r) => ({
        id: Number(r.id),
        complaintId: r.complaint_id !== null && r.complaint_id !== undefined ? Number(r.complaint_id) : null,
        complaintCode: r.complaint_code ? String(r.complaint_code) : null,
        title: String(r.title),
        message: String(r.message),
        isRead: Number(r.is_read) === 1,
        createdAt: String(r.created_at),
      })),
      unreadCount,
    });
  });

  app.patch('/api/notifications/:id/read', requireAuth, (req: AuthRequest, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid notification ID.' });
      return;
    }
    const result = db
      .prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?')
      .run(id, req.user!.id);
    if (Number(result.changes) === 0) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/notifications/read-all', requireAuth, (req: AuthRequest, res) => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0').run(req.user!.id);
    res.json({ ok: true });
  });

  // ==========================
  // CITIZEN / USER COMPLAINTS
  // ==========================

  app.get('/api/complaints/mine', requireAuth, (req: AuthRequest, res) => {
    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const pageSize = Math.min(30, Math.max(1, Number.parseInt(String(req.query.pageSize || '10'), 10) || 10));
    const offset = (page - 1) * pageSize;

    const { clauses, params } = buildComplaintFilters(req.query, 'c');
    clauses.unshift('c.reporter_id = ?');
    params.unshift(req.user!.id);
    const whereSql = `WHERE ${clauses.join(' AND ')}`;

    const statsRow = db
      .prepare(`
        SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending,
          SUM(CASE WHEN status IN ('Reviewed', 'Assigned', 'In Progress') THEN 1 ELSE 0 END) AS in_progress,
          SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
          SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) AS rejected
        FROM complaints
        WHERE reporter_id = ?
      `)
      .get(req.user!.id) as Record<string, number>;

    const countRow = db
      .prepare(`
        SELECT COUNT(*) AS cnt
        FROM complaints c
        INNER JOIN categories cat ON cat.id = c.category_id
        ${whereSql}
      `)
      .get(...params) as { cnt: number };

    const rows = db
      .prepare(`${COMPLAINT_SELECT} ${whereSql} ORDER BY c.created_at DESC LIMIT ? OFFSET ?`)
      .all(...params, pageSize, offset);

    res.json({
      stats: {
        total: Number(statsRow.total || 0),
        pending: Number(statsRow.pending || 0),
        inProgress: Number(statsRow.in_progress || 0),
        resolved: Number(statsRow.resolved || 0),
        rejected: Number(statsRow.rejected || 0),
      },
      items: rows.map((r) => mapComplaintRow(r, true)),
      total: Number(countRow.cnt || 0),
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(Number(countRow.cnt || 0) / pageSize)),
    });
  });

  app.post('/api/complaints', requireAuth, (req: AuthRequest, res) => {
    const parsed = createComplaintSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(firstZodError(parsed.error.issues));
      return;
    }

    const catRow = db.prepare('SELECT id, name FROM categories WHERE id = ?').get(parsed.data.categoryId) as
      | { id: number; name: string }
      | undefined;
    if (!catRow) {
      res.status(400).json({
        error: 'Selected category does not exist.',
        fieldErrors: { categoryId: 'Please choose a valid category.' },
      });
      return;
    }

    const imageResult = saveBase64Image(parsed.data.photoDataUrl);
    if (!imageResult.ok) {
      res.status(400).json({ error: imageResult.error, fieldErrors: { photoDataUrl: imageResult.error } });
      return;
    }

    const now = new Date().toISOString();
    const incidentAt =
      parsed.data.incidentAt && !Number.isNaN(Date.parse(parsed.data.incidentAt))
        ? new Date(parsed.data.incidentAt).toISOString()
        : now;
    const complaintCode = generateNextComplaintCode();

    const insertRes = db
      .prepare(`
        INSERT INTO complaints (
          complaint_code, reporter_id, category_id, assigned_staff_id,
          title, description, location, latitude, longitude,
          priority, status, is_public, photo_url, incident_at, created_at, updated_at
        ) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?, ?, ?, ?)
      `)
      .run(
        complaintCode,
        req.user!.id,
        catRow.id,
        parsed.data.title,
        parsed.data.description,
        parsed.data.location,
        parsed.data.latitude ?? null,
        parsed.data.longitude ?? null,
        parsed.data.priority,
        parsed.data.isPublic ? 1 : 0,
        imageResult.url,
        incidentAt,
        now,
        now,
      );

    const complaintId = Number(insertRes.lastInsertRowid);
    addStatusHistory(complaintId, req.user!.id, null, 'Pending', 'Complaint submitted by resident.');

    createNotification(
      req.user!.id,
      complaintId,
      `Report ${complaintCode} submitted`,
      `Your complaint "${parsed.data.title}" has been logged with status Pending.`,
    );

    const admins = db.prepare(`SELECT id FROM users WHERE role = 'admin' AND is_active = 1`).all() as Array<{ id: number }>;
    for (const adm of admins) {
      createNotification(
        adm.id,
        complaintId,
        `New ${parsed.data.priority} report ${complaintCode}`,
        `${req.user!.fullName} reported "${parsed.data.title}" (${catRow.name}).`,
      );
    }

    const created = db
      .prepare(`${COMPLAINT_SELECT} WHERE c.id = ?`)
      .get(complaintId) as Record<string, unknown>;

    res.status(201).json({
      complaint: mapComplaintRow(created, true),
      message: `Report ${complaintCode} submitted successfully.`,
    });
  });

  // ==========================
  // MAINTENANCE STAFF ENDPOINTS
  // ==========================

  app.get('/api/staff/complaints', requireRole('staff'), (req: AuthRequest, res) => {
    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const pageSize = Math.min(30, Math.max(1, Number.parseInt(String(req.query.pageSize || '10'), 10) || 10));
    const offset = (page - 1) * pageSize;

    const { clauses, params } = buildComplaintFilters(req.query, 'c');
    clauses.unshift('c.assigned_staff_id = ?');
    params.unshift(req.user!.id);
    const whereSql = `WHERE ${clauses.join(' AND ')}`;

    const statsRow = db
      .prepare(`
        SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN status IN ('Assigned', 'Reviewed') THEN 1 ELSE 0 END) AS pending_tasks,
          SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress,
          SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved
        FROM complaints
        WHERE assigned_staff_id = ?
      `)
      .get(req.user!.id) as Record<string, number>;

    const countRow = db
      .prepare(`
        SELECT COUNT(*) AS cnt
        FROM complaints c
        INNER JOIN categories cat ON cat.id = c.category_id
        ${whereSql}
      `)
      .get(...params) as { cnt: number };

    const rows = db
      .prepare(`${COMPLAINT_SELECT} ${whereSql} ORDER BY c.updated_at DESC LIMIT ? OFFSET ?`)
      .all(...params, pageSize, offset);

    res.json({
      stats: {
        total: Number(statsRow.total || 0),
        pendingTasks: Number(statsRow.pending_tasks || 0),
        inProgress: Number(statsRow.in_progress || 0),
        resolved: Number(statsRow.resolved || 0),
      },
      items: rows.map((r) => mapComplaintRow(r, true)),
      total: Number(countRow.cnt || 0),
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(Number(countRow.cnt || 0) / pageSize)),
    });
  });

  app.patch('/api/staff/complaints/:id', requireRole('staff'), (req: AuthRequest, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid complaint ID.' });
      return;
    }

    const existing = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }
    if (Number(existing.assigned_staff_id) !== req.user!.id) {
      res.status(403).json({ error: 'You may only update complaints assigned to you.' });
      return;
    }

    const parsed = staffUpdateComplaintSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(firstZodError(parsed.error.issues));
      return;
    }

    const photoRes = saveBase64Image(parsed.data.resolutionPhotoDataUrl);
    if (!photoRes.ok) {
      res.status(400).json({ error: photoRes.error });
      return;
    }

    const oldStatus = String(existing.status);
    const newStatus = parsed.data.status;
    const remarks = parsed.data.resolutionRemarks ?? (existing.resolution_remarks ? String(existing.resolution_remarks) : null);
    const newPhoto = photoRes.url ?? (existing.resolution_photo_url ? String(existing.resolution_photo_url) : null);
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE complaints
      SET status = ?, resolution_remarks = ?, resolution_photo_url = ?, updated_at = ?
      WHERE id = ?
    `).run(newStatus, remarks, newPhoto, now, id);

    addStatusHistory(
      id,
      req.user!.id,
      oldStatus,
      newStatus,
      remarks || `Status updated to ${newStatus} by maintenance staff.`,
    );

    const code = String(existing.complaint_code);
    const title = String(existing.title);
    createNotification(
      Number(existing.reporter_id),
      id,
      `Update on ${code}: ${newStatus}`,
      newStatus === 'Resolved'
        ? `Your report "${title}" has been marked Resolved.${remarks ? ` Note: ${remarks}` : ''}`
        : `Work status on "${title}" is now ${newStatus}.`,
    );

    const admins = db.prepare(`SELECT id FROM users WHERE role = 'admin' AND is_active = 1`).all() as Array<{ id: number }>;
    for (const adm of admins) {
      createNotification(
        adm.id,
        id,
        `${req.user!.fullName} updated ${code}`,
        `Task status changed from ${oldStatus} to ${newStatus}.`,
      );
    }

    const updated = db.prepare(`${COMPLAINT_SELECT} WHERE c.id = ?`).get(id) as Record<string, unknown>;
    res.json({
      complaint: mapComplaintRow(updated, true),
      message: `Task ${code} updated to ${newStatus}.`,
    });
  });

  // ==========================
  // ADMINISTRATOR ENDPOINTS
  // ==========================

  app.get('/api/admin/stats', requireRole('admin'), (_req, res) => {
    const userCounts = db
      .prepare(`
        SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN role = 'citizen' THEN 1 ELSE 0 END) AS citizens,
          SUM(CASE WHEN role = 'staff' THEN 1 ELSE 0 END) AS staff
        FROM users
      `)
      .get() as { total: number; citizens: number; staff: number };

    const cCounts = db
      .prepare(`
        SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending,
          SUM(CASE WHEN status = 'Reviewed' THEN 1 ELSE 0 END) AS reviewed,
          SUM(CASE WHEN status = 'Assigned' THEN 1 ELSE 0 END) AS assigned,
          SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress,
          SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
          SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) AS rejected
        FROM complaints
      `)
      .get() as Record<string, number>;

    const unreadMsgRow = db
      .prepare('SELECT COUNT(*) AS cnt FROM contact_messages WHERE is_read = 0')
      .get() as { cnt: number };

    // Last 6 months series from database
    const months: Array<{ key: string; label: string }> = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
      months.push({ key, label });
    }

    const monthlyRows = db
      .prepare(`
        SELECT
          substr(created_at, 1, 7) AS ym,
          COUNT(*) AS total,
          SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
          SUM(CASE WHEN status IN ('Pending', 'Reviewed', 'Assigned', 'In Progress') THEN 1 ELSE 0 END) AS pending
        FROM complaints
        GROUP BY ym
      `)
      .all() as Array<{ ym: string; total: number; resolved: number; pending: number }>;

    const monthMap = new Map(monthlyRows.map((r) => [r.ym, r]));
    const monthly = months.map((m) => {
      const row = monthMap.get(m.key);
      return {
        month: m.label,
        total: Number(row?.total || 0),
        resolved: Number(row?.resolved || 0),
        pending: Number(row?.pending || 0),
      };
    });

    const catRows = db
      .prepare(`
        SELECT
          cat.name AS category,
          COUNT(c.id) AS count,
          SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved
        FROM categories cat
        LEFT JOIN complaints c ON c.category_id = cat.id
        GROUP BY cat.id
        ORDER BY count DESC, cat.name ASC
      `)
      .all() as Array<{ category: string; count: number; resolved: number }>;

    const staffPerfRows = db
      .prepare(`
        SELECT
          u.id, u.full_name, u.department, u.is_active,
          COUNT(c.id) AS total_assigned,
          SUM(CASE WHEN c.status IN ('Assigned', 'In Progress') THEN 1 ELSE 0 END) AS in_progress,
          SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved
        FROM users u
        LEFT JOIN complaints c ON c.assigned_staff_id = u.id
        WHERE u.role = 'staff'
        GROUP BY u.id
        ORDER BY resolved DESC, total_assigned DESC
      `)
      .all() as Array<Record<string, unknown>>;

    const recentComplaints = db
      .prepare(`${COMPLAINT_SELECT} ORDER BY c.created_at DESC LIMIT 6`)
      .all()
      .map((r) => mapComplaintRow(r, true));

    const recentUsers = db
      .prepare(`SELECT * FROM users ORDER BY created_at DESC LIMIT 6`)
      .all()
      .map((r) => mapUserRow(r));

    res.json({
      totalUsers: Number(userCounts.total || 0),
      totalCitizens: Number(userCounts.citizens || 0),
      totalStaff: Number(userCounts.staff || 0),
      totalComplaints: Number(cCounts.total || 0),
      pending: Number(cCounts.pending || 0),
      reviewed: Number(cCounts.reviewed || 0),
      assigned: Number(cCounts.assigned || 0),
      inProgress: Number(cCounts.in_progress || 0),
      resolved: Number(cCounts.resolved || 0),
      rejected: Number(cCounts.rejected || 0),
      unreadMessages: Number(unreadMsgRow.cnt || 0),
      monthly,
      byCategory: catRows.map((c) => ({
        category: String(c.category),
        count: Number(c.count || 0),
        resolved: Number(c.resolved || 0),
      })),
      staffPerformance: staffPerfRows.map((s) => ({
        id: Number(s.id),
        fullName: String(s.full_name),
        department: s.department ? String(s.department) : null,
        isActive: Number(s.is_active) === 1,
        totalAssigned: Number(s.total_assigned || 0),
        inProgress: Number(s.in_progress || 0),
        resolved: Number(s.resolved || 0),
      })),
      recentComplaints,
      recentUsers,
    });
  });

  app.get('/api/admin/complaints', requireRole('admin'), (req, res) => {
    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const pageSize = Math.min(50, Math.max(1, Number.parseInt(String(req.query.pageSize || '12'), 10) || 12));
    const offset = (page - 1) * pageSize;

    const { clauses, params } = buildComplaintFilters(req.query, 'c');
    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

    const countRow = db
      .prepare(`
        SELECT COUNT(*) AS cnt
        FROM complaints c
        INNER JOIN categories cat ON cat.id = c.category_id
        ${whereSql}
      `)
      .get(...params) as { cnt: number };

    const rows = db
      .prepare(`${COMPLAINT_SELECT} ${whereSql} ORDER BY c.created_at DESC LIMIT ? OFFSET ?`)
      .all(...params, pageSize, offset);

    res.json({
      items: rows.map((r) => mapComplaintRow(r, true)),
      total: Number(countRow.cnt || 0),
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(Number(countRow.cnt || 0) / pageSize)),
    });
  });

  app.patch('/api/admin/complaints/:id', requireRole('admin'), (req: AuthRequest, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid complaint ID.' });
      return;
    }

    const existing = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }

    const parsed = adminUpdateComplaintSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(firstZodError(parsed.error.issues));
      return;
    }

    const oldStatus = String(existing.status) as ComplaintStatus;
    let nextStatus: ComplaintStatus = parsed.data.status ?? oldStatus;
    const oldStaffId =
      existing.assigned_staff_id !== null && existing.assigned_staff_id !== undefined
        ? Number(existing.assigned_staff_id)
        : null;
    const nextStaffId =
      parsed.data.assignedStaffId !== undefined ? parsed.data.assignedStaffId : oldStaffId;

    if (nextStaffId !== null) {
      const staffUser = db
        .prepare(`SELECT id, full_name, is_active FROM users WHERE id = ? AND role = 'staff'`)
        .get(nextStaffId) as { id: number; full_name: string; is_active: number } | undefined;
      if (!staffUser || staffUser.is_active !== 1) {
        res.status(400).json({ error: 'Selected maintenance staff account is invalid or inactive.' });
        return;
      }
      if (parsed.data.assignedStaffId !== undefined && parsed.data.assignedStaffId !== oldStaffId && !parsed.data.status) {
        nextStatus = 'Assigned';
      }
    }

    if (nextStatus === 'Rejected' && !parsed.data.rejectionReason?.trim() && !existing.rejection_reason) {
      res.status(400).json({
        error: 'A clear rejection reason is required when rejecting a complaint.',
        fieldErrors: { rejectionReason: 'Please explain why this complaint is rejected.' },
      });
      return;
    }

    const photoRes = saveBase64Image(parsed.data.resolutionPhotoDataUrl);
    if (!photoRes.ok) {
      res.status(400).json({ error: photoRes.error });
      return;
    }

    const now = new Date().toISOString();
    const adminRemarks =
      parsed.data.adminRemarks !== undefined ? parsed.data.adminRemarks : (existing.admin_remarks as string | null);
    const rejectionReason =
      parsed.data.rejectionReason !== undefined
        ? parsed.data.rejectionReason
        : (existing.rejection_reason as string | null);
    const resolutionRemarks =
      parsed.data.resolutionRemarks !== undefined
        ? parsed.data.resolutionRemarks
        : (existing.resolution_remarks as string | null);
    const resolutionPhotoUrl =
      photoRes.url ?? (existing.resolution_photo_url ? String(existing.resolution_photo_url) : null);

    db.prepare(`
      UPDATE complaints
      SET status = ?, assigned_staff_id = ?, admin_remarks = ?, rejection_reason = ?,
          resolution_remarks = ?, resolution_photo_url = ?, updated_at = ?
      WHERE id = ?
    `).run(nextStatus, nextStaffId, adminRemarks, rejectionReason, resolutionRemarks, resolutionPhotoUrl, now, id);

    const code = String(existing.complaint_code);
    const title = String(existing.title);
    const reporterId = Number(existing.reporter_id);

    if (nextStaffId !== null && nextStaffId !== oldStaffId) {
      db.prepare(`
        INSERT INTO complaint_assignments (complaint_id, staff_id, assigned_by, note, assigned_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(id, nextStaffId, req.user!.id, parsed.data.assignmentNote || adminRemarks || null, now);

      createNotification(
        nextStaffId,
        id,
        `New Task Assigned: ${code}`,
        `You have been assigned "${title}" at ${String(existing.location)}.`,
      );
    }

    if (nextStatus !== oldStatus) {
      const historyNote =
        nextStatus === 'Rejected'
          ? rejectionReason || 'Rejected by administrator.'
          : parsed.data.assignmentNote || adminRemarks || resolutionRemarks || `Status updated to ${nextStatus}.`;

      addStatusHistory(id, req.user!.id, oldStatus, nextStatus, historyNote);

      createNotification(
        reporterId,
        id,
        `Report ${code} is now ${nextStatus}`,
        nextStatus === 'Rejected'
          ? `Your report "${title}" was rejected. Reason: ${rejectionReason || 'See complaint details.'}`
          : `Update for "${title}": Status changed to ${nextStatus}.`,
      );
    } else if (parsed.data.adminRemarks && parsed.data.adminRemarks !== existing.admin_remarks) {
      addStatusHistory(id, req.user!.id, oldStatus, nextStatus, parsed.data.adminRemarks);
    }

    const updated = db.prepare(`${COMPLAINT_SELECT} WHERE c.id = ?`).get(id) as Record<string, unknown>;
    res.json({
      complaint: mapComplaintRow(updated, true),
      message: `Complaint ${code} updated successfully.`,
    });
  });

  app.get('/api/admin/complaints/export', requireRole('admin'), (req, res) => {
    const { clauses, params } = buildComplaintFilters(req.query, 'c');
    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db
      .prepare(`${COMPLAINT_SELECT} ${whereSql} ORDER BY c.created_at DESC`)
      .all(...params) as Array<Record<string, unknown>>;

    const headers = [
      'Complaint ID',
      'Title',
      'Category',
      'Priority',
      'Status',
      'Location',
      'Reporter',
      'Reporter Email',
      'Assigned Staff',
      'Department',
      'Admin Remarks',
      'Resolution Remarks',
      'Rejection Reason',
      'Submitted At',
      'Updated At',
    ];

    const lines = [
      headers.map(neutralizeCsvCell).join(','),
      ...rows.map((r) =>
        [
          r.complaint_code,
          r.title,
          r.category_name,
          r.priority,
          r.status,
          r.location,
          r.reporter_name,
          r.reporter_email,
          r.assigned_staff_name ?? '',
          r.assigned_staff_department ?? '',
          r.admin_remarks ?? '',
          r.resolution_remarks ?? '',
          r.rejection_reason ?? '',
          r.created_at,
          r.updated_at,
        ]
          .map(neutralizeCsvCell)
          .join(','),
      ),
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="sajilofix-complaints.csv"');
    res.send(lines.join('\r\n'));
  });

  app.get('/api/admin/users', requireRole('admin'), (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const role = typeof req.query.role === 'string' ? req.query.role.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';

    const clauses: string[] = [];
    const params: SQLInputValue[] = [];

    if (search) {
      const like = `%${search}%`;
      clauses.push('(u.full_name LIKE ? OR u.username LIKE ? OR u.email LIKE ? OR u.address LIKE ?)');
      params.push(like, like, like, like);
    }
    if (role && ['citizen', 'staff', 'admin'].includes(role)) {
      clauses.push('u.role = ?');
      params.push(role);
    }
    if (status === 'active') {
      clauses.push('u.is_active = 1');
    } else if (status === 'inactive') {
      clauses.push('u.is_active = 0');
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db
      .prepare(`
        SELECT u.*,
          (SELECT COUNT(*) FROM complaints c WHERE c.reporter_id = u.id) AS reported_count,
          (SELECT COUNT(*) FROM complaints c WHERE c.assigned_staff_id = u.id) AS assigned_count,
          (SELECT COUNT(*) FROM complaints c WHERE c.assigned_staff_id = u.id AND c.status = 'Resolved') AS resolved_count
        FROM users u
        ${whereSql}
        ORDER BY u.created_at DESC
      `)
      .all(...params) as Array<Record<string, unknown>>;

    res.json({
      users: rows.map((r) => ({
        ...mapUserRow(r),
        reportedCount: Number(r.reported_count || 0),
        assignedCount: Number(r.assigned_count || 0),
        resolvedCount: Number(r.resolved_count || 0),
      })),
    });
  });

  app.post('/api/admin/staff', requireRole('admin'), (req, res) => {
    const parsed = createStaffSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(firstZodError(parsed.error.issues));
      return;
    }

    const pwCheck = isStrongPassword(parsed.data.password);
    if (!pwCheck.ok) {
      res.status(400).json({ error: pwCheck.error, fieldErrors: { password: pwCheck.error! } });
      return;
    }

    const existingUser = db
      .prepare('SELECT id FROM users WHERE username = ? OR email = ?')
      .get(parsed.data.username, parsed.data.email);
    if (existingUser) {
      res.status(409).json({ error: 'A user with that username or email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const result = db
      .prepare(`
        INSERT INTO users (full_name, username, email, phone, address, role, department, is_active, password_hash, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 'staff', ?, 1, ?, ?, ?)
      `)
      .run(
        parsed.data.fullName,
        parsed.data.username,
        parsed.data.email.toLowerCase(),
        parsed.data.phone,
        parsed.data.address,
        parsed.data.department,
        hashPassword(parsed.data.password),
        now,
        now,
      );

    const row = db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as Record<string, unknown>;
    res.status(201).json({
      user: mapUserRow(row),
      message: `Staff account for ${parsed.data.fullName} created.`,
    });
  });

  app.patch('/api/admin/staff/:id', requireRole('admin'), (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid staff ID.' });
      return;
    }
    const existing = db.prepare(`SELECT * FROM users WHERE id = ? AND role = 'staff'`).get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Maintenance staff account not found.' });
      return;
    }

    const parsed = updateStaffSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(firstZodError(parsed.error.issues));
      return;
    }

    const nextActive =
      parsed.data.isActive !== undefined ? (parsed.data.isActive ? 1 : 0) : Number(existing.is_active);
    db.prepare(`
      UPDATE users
      SET full_name = ?, phone = ?, address = ?, department = ?, is_active = ?, updated_at = ?
      WHERE id = ?
    `).run(
      parsed.data.fullName,
      parsed.data.phone,
      parsed.data.address,
      parsed.data.department,
      nextActive,
      new Date().toISOString(),
      id,
    );

    if (nextActive === 0) {
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
    }

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ user: mapUserRow(updated), message: 'Staff details updated.' });
  });

  app.patch('/api/admin/users/:id/status', requireRole('admin'), (req: AuthRequest, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid user ID.' });
      return;
    }
    if (id === req.user!.id) {
      res.status(400).json({ error: 'You cannot deactivate your own administrator account.' });
      return;
    }

    const isActive = Boolean(req.body?.isActive);
    const existing = db.prepare('SELECT id, full_name FROM users WHERE id = ?').get(id) as
      | { id: number; full_name: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    db.prepare('UPDATE users SET is_active = ?, updated_at = ? WHERE id = ?').run(
      isActive ? 1 : 0,
      new Date().toISOString(),
      id,
    );
    if (!isActive) {
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
    }

    res.json({
      ok: true,
      isActive,
      message: `${existing.full_name}'s account is now ${isActive ? 'active' : 'deactivated'}.`,
    });
  });

  app.get('/api/admin/messages', requireRole('admin'), (_req, res) => {
    const rows = db
      .prepare('SELECT * FROM contact_messages ORDER BY created_at DESC')
      .all() as Array<Record<string, unknown>>;
    res.json({
      messages: rows.map((r) => ({
        id: Number(r.id),
        name: String(r.name),
        email: String(r.email),
        subject: String(r.subject),
        message: String(r.message),
        isRead: Number(r.is_read) === 1,
        createdAt: String(r.created_at),
      })),
    });
  });

  app.patch('/api/admin/messages/:id/read', requireRole('admin'), (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid message ID.' });
      return;
    }
    const isRead = req.body?.isRead !== undefined ? (req.body.isRead ? 1 : 0) : 1;
    const result = db.prepare('UPDATE contact_messages SET is_read = ? WHERE id = ?').run(isRead, id);
    if (Number(result.changes) === 0) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    res.json({ ok: true, isRead: isRead === 1 });
  });

  // Unknown API route handler
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // ==========================
  // VITE / STATIC SERVING
  // ==========================

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Global error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[SajiloFix Server Error]', err);
    if (res.headersSent) return;
    res.status(500).json({ error: 'An unexpected server error occurred. Please try again.' });
  });

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`SajiloFix server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SajiloFix server:', err);
  process.exit(1);
});
