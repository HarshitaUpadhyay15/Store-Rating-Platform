import express, { type NextFunction, type Request, type Response } from 'express';
import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import {
  ROLES,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
  validateRatingValue,
  type UserRole,
} from './shared/validation.ts';
import {
  hashPassword,
  signSessionToken,
  verifyEnvAdminPasscode,
  verifyPassword,
  verifySessionToken,
} from './server/auth.ts';
import {
  createStore,
  createUser,
  findUserByEmail,
  findUserById,
  getAdminStats,
  getStoreOwnerDashboard,
  getStoresWithRatings,
  getUserDetailById,
  hasSystemAdmin,
  listAllUsers,
  toPublicUser,
  updateUserPasswordHash,
  upsertRating,
  type UserRecord,
} from './server/db.ts';

dotenv.config();

interface AuthenticatedRequest extends Request {
  currentUser?: UserRecord;
}

const PORT = Number(process.env['PORT'] ?? 3000);
const IS_PROD = process.env['NODE_ENV'] === 'production';

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  const user = findUserById(payload.userId);
  if (!user || user.tokenVersion !== payload.tokenVersion) {
    res.status(401).json({ error: 'Session invalidated. Please sign in again.' });
    return;
  }
  req.currentUser = user;
  next();
}

function requireRole(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.currentUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.currentUser.role)) {
      res.status(403).json({ error: 'You do not have permission to access this resource.' });
      return;
    }
    next();
  };
}

function sortRecords<T extends Record<string, unknown>>(
  rows: T[],
  sortBy: string,
  sortDir: string,
  allowedKeys: string[],
): T[] {
  if (!allowedKeys.includes(sortBy)) return rows;
  const dir = sortDir === 'desc' ? -1 : 1;
  return [...rows].sort((a, b) => {
    const valA = a[sortBy];
    const valB = b[sortBy];
    if (valA === null || valA === undefined) return valB === null || valB === undefined ? 0 : 1;
    if (valB === null || valB === undefined) return -1;
    if (typeof valA === 'number' && typeof valB === 'number') {
      return (valA - valB) * dir;
    }
    return String(valA).localeCompare(String(valB), undefined, { sensitivity: 'base' }) * dir;
  });
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '64kb' }));
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // Auth status (indicates if initial system administrator exists)
  app.get('/api/auth/status', (_req, res) => {
    res.json({
      hasAdmin: hasSystemAdmin(),
      adminPasscodeConfigured: Boolean(process.env['ADMIN_PASSCODE']?.trim()),
    });
  });

  // One-time System Administrator bootstrap route
  app.post('/api/auth/bootstrap-admin', async (req, res) => {
    try {
      if (hasSystemAdmin()) {
        res.status(409).json({ error: 'System Administrator account has already been initialized.' });
        return;
      }

      const { name, email, address, password } = req.body ?? {};
      const nameErr = validateName(name);
      if (nameErr) {
        res.status(400).json({ error: nameErr, field: 'name' });
        return;
      }
      const emailErr = validateEmail(email);
      if (emailErr) {
        res.status(400).json({ error: emailErr, field: 'email' });
        return;
      }
      const addressErr = validateAddress(address);
      if (addressErr) {
        res.status(400).json({ error: addressErr, field: 'address' });
        return;
      }
      const passwordErr = validatePassword(password);
      if (passwordErr) {
        res.status(400).json({ error: passwordErr, field: 'password' });
        return;
      }

      const user = await createUser({
        name: String(name),
        email: String(email),
        address: String(address),
        passwordHash: hashPassword(String(password)),
        role: ROLES.SYSTEM_ADMIN,
      });

      const token = signSessionToken({
        userId: user.id,
        role: user.role,
        tokenVersion: user.tokenVersion,
      });

      res.status(201).json({ token, user: toPublicUser(user) });
    } catch (err) {
      if (err instanceof Error && err.message === 'EMAIL_EXISTS') {
        res.status(409).json({ error: 'An account with this email already exists.', field: 'email' });
        return;
      }
      console.error('Admin bootstrap failed:', err);
      res.status(500).json({ error: 'Unable to initialize System Administrator account.' });
    }
  });

  // Normal User self-registration
  app.post('/api/auth/signup', async (req, res) => {
    try {
      const { name, email, address, password } = req.body ?? {};
      const nameErr = validateName(name);
      if (nameErr) {
        res.status(400).json({ error: nameErr, field: 'name' });
        return;
      }
      const emailErr = validateEmail(email);
      if (emailErr) {
        res.status(400).json({ error: emailErr, field: 'email' });
        return;
      }
      const addressErr = validateAddress(address);
      if (addressErr) {
        res.status(400).json({ error: addressErr, field: 'address' });
        return;
      }
      const passwordErr = validatePassword(password);
      if (passwordErr) {
        res.status(400).json({ error: passwordErr, field: 'password' });
        return;
      }

      const user = await createUser({
        name: String(name),
        email: String(email),
        address: String(address),
        passwordHash: hashPassword(String(password)),
        role: ROLES.NORMAL_USER,
      });

      const token = signSessionToken({
        userId: user.id,
        role: user.role,
        tokenVersion: user.tokenVersion,
      });

      res.status(201).json({ token, user: toPublicUser(user) });
    } catch (err) {
      if (err instanceof Error && err.message === 'EMAIL_EXISTS') {
        res.status(409).json({ error: 'An account with this email already exists.', field: 'email' });
        return;
      }
      console.error('Signup failed:', err);
      res.status(500).json({ error: 'Unable to register account.' });
    }
  });

  // Single login endpoint for all roles
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    const emailErr = validateEmail(email);
    if (emailErr) {
      res.status(400).json({ error: emailErr, field: 'email' });
      return;
    }
    if (typeof password !== 'string' || password.length === 0) {
      res.status(400).json({ error: 'Password is required.', field: 'password' });
      return;
    }

    const user = findUserByEmail(String(email));
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const passwordMatches =
      verifyPassword(password, user.passwordHash) ||
      (user.role === ROLES.SYSTEM_ADMIN && verifyEnvAdminPasscode(password));

    if (!passwordMatches) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signSessionToken({
      userId: user.id,
      role: user.role,
      tokenVersion: user.tokenVersion,
    });

    res.json({ token, user: toPublicUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: toPublicUser(req.currentUser!) });
  });

  app.patch('/api/auth/password', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { currentPassword, newPassword } = req.body ?? {};
      if (typeof currentPassword !== 'string' || currentPassword.length === 0) {
        res.status(400).json({ error: 'Current password is required.', field: 'currentPassword' });
        return;
      }
      const newPasswordErr = validatePassword(newPassword);
      if (newPasswordErr) {
        res.status(400).json({ error: newPasswordErr, field: 'newPassword' });
        return;
      }

      const user = req.currentUser!;
      const validCurrent =
        verifyPassword(currentPassword, user.passwordHash) ||
        (user.role === ROLES.SYSTEM_ADMIN && verifyEnvAdminPasscode(currentPassword));

      if (!validCurrent) {
        res.status(401).json({ error: 'Current password is incorrect.', field: 'currentPassword' });
        return;
      }

      const updated = await updateUserPasswordHash(user.id, hashPassword(String(newPassword)));
      if (!updated) {
        res.status(404).json({ error: 'User account not found.' });
        return;
      }

      const token = signSessionToken({
        userId: updated.id,
        role: updated.role,
        tokenVersion: updated.tokenVersion,
      });

      res.json({ token, user: toPublicUser(updated), message: 'Password updated successfully.' });
    } catch (err) {
      console.error('Password update failed:', err);
      res.status(500).json({ error: 'Unable to update password.' });
    }
  });

  // System Administrator routes
  app.get('/api/admin/dashboard', requireAuth, requireRole([ROLES.SYSTEM_ADMIN]), (_req, res) => {
    res.json({ stats: getAdminStats() });
  });

  app.get('/api/admin/users', requireAuth, requireRole([ROLES.SYSTEM_ADMIN]), (req, res) => {
    const name = typeof req.query['name'] === 'string' ? req.query['name'] : '';
    const email = typeof req.query['email'] === 'string' ? req.query['email'] : '';
    const address = typeof req.query['address'] === 'string' ? req.query['address'] : '';
    const role = typeof req.query['role'] === 'string' ? req.query['role'] : 'ALL';
    const sortBy = typeof req.query['sortBy'] === 'string' ? req.query['sortBy'] : 'name';
    const sortDir = typeof req.query['sortDir'] === 'string' ? req.query['sortDir'] : 'asc';

    const filtered = listAllUsers({ name, email, address, role });
    const sorted = sortRecords(filtered as unknown as Record<string, unknown>[], sortBy, sortDir, [
      'name',
      'email',
      'address',
      'role',
      'createdAt',
    ]);
    res.json({ users: sorted });
  });

  app.get('/api/admin/users/:id', requireAuth, requireRole([ROLES.SYSTEM_ADMIN]), (req, res) => {
    const userId = Number(req.params['id']);
    if (!Number.isInteger(userId) || userId <= 0) {
      res.status(400).json({ error: 'Invalid user ID.' });
      return;
    }
    const detail = getUserDetailById(userId);
    if (!detail) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: detail });
  });

  app.post('/api/admin/users', requireAuth, requireRole([ROLES.SYSTEM_ADMIN]), async (req, res) => {
    try {
      const { name, email, address, password, role } = req.body ?? {};
      const nameErr = validateName(name);
      if (nameErr) {
        res.status(400).json({ error: nameErr, field: 'name' });
        return;
      }
      const emailErr = validateEmail(email);
      if (emailErr) {
        res.status(400).json({ error: emailErr, field: 'email' });
        return;
      }
      const addressErr = validateAddress(address);
      if (addressErr) {
        res.status(400).json({ error: addressErr, field: 'address' });
        return;
      }
      const passwordErr = validatePassword(password);
      if (passwordErr) {
        res.status(400).json({ error: passwordErr, field: 'password' });
        return;
      }

      const validRoles = Object.values(ROLES) as string[];
      if (typeof role !== 'string' || !validRoles.includes(role)) {
        res.status(400).json({ error: 'Please select a valid user role.', field: 'role' });
        return;
      }

      const created = await createUser({
        name: String(name),
        email: String(email),
        address: String(address),
        passwordHash: hashPassword(String(password)),
        role: role as UserRole,
      });

      res.status(201).json({ user: toPublicUser(created) });
    } catch (err) {
      if (err instanceof Error && err.message === 'EMAIL_EXISTS') {
        res.status(409).json({ error: 'A user with this email already exists.', field: 'email' });
        return;
      }
      console.error('Admin create user failed:', err);
      res.status(500).json({ error: 'Unable to create user.' });
    }
  });

  app.get('/api/admin/stores', requireAuth, requireRole([ROLES.SYSTEM_ADMIN]), (req, res) => {
    const name = typeof req.query['name'] === 'string' ? req.query['name'].trim().toLowerCase() : '';
    const email = typeof req.query['email'] === 'string' ? req.query['email'].trim().toLowerCase() : '';
    const address = typeof req.query['address'] === 'string' ? req.query['address'].trim().toLowerCase() : '';
    const sortBy = typeof req.query['sortBy'] === 'string' ? req.query['sortBy'] : 'name';
    const sortDir = typeof req.query['sortDir'] === 'string' ? req.query['sortDir'] : 'asc';

    const stores = getStoresWithRatings(null).filter((s) => {
      if (name && !s.name.toLowerCase().includes(name)) return false;
      if (email && !s.email.toLowerCase().includes(email)) return false;
      if (address && !s.address.toLowerCase().includes(address)) return false;
      return true;
    });

    const sorted = sortRecords(stores as unknown as Record<string, unknown>[], sortBy, sortDir, [
      'name',
      'email',
      'address',
      'overallRating',
      'totalRatings',
      'createdAt',
    ]);
    res.json({ stores: sorted });
  });

  app.post('/api/admin/stores', requireAuth, requireRole([ROLES.SYSTEM_ADMIN]), async (req, res) => {
    try {
      const { name, email, address, ownerId, createOwnerAccount, ownerPassword } = req.body ?? {};
      const nameErr = validateName(name);
      if (nameErr) {
        res.status(400).json({ error: nameErr, field: 'name' });
        return;
      }
      const emailErr = validateEmail(email);
      if (emailErr) {
        res.status(400).json({ error: emailErr, field: 'email' });
        return;
      }
      const addressErr = validateAddress(address);
      if (addressErr) {
        res.status(400).json({ error: addressErr, field: 'address' });
        return;
      }

      let resolvedOwnerId: number | null = null;
      if (createOwnerAccount === true) {
        const ownerPassErr = validatePassword(ownerPassword);
        if (ownerPassErr) {
          res.status(400).json({ error: ownerPassErr, field: 'ownerPassword' });
          return;
        }
        const ownerUser = await createUser({
          name: String(name),
          email: String(email),
          address: String(address),
          passwordHash: hashPassword(String(ownerPassword)),
          role: ROLES.STORE_OWNER,
        });
        resolvedOwnerId = ownerUser.id;
      } else if (ownerId !== null && ownerId !== undefined && ownerId !== '') {
        const parsedOwnerId = Number(ownerId);
        if (!Number.isInteger(parsedOwnerId) || parsedOwnerId <= 0) {
          res.status(400).json({ error: 'Invalid store owner selection.', field: 'ownerId' });
          return;
        }
        resolvedOwnerId = parsedOwnerId;
      }

      const store = await createStore({
        name: String(name),
        email: String(email),
        address: String(address),
        ownerId: resolvedOwnerId,
      });

      res.status(201).json({ store });
    } catch (err) {
      if (err instanceof Error) {
        if (err.message === 'STORE_EMAIL_EXISTS' || err.message === 'EMAIL_EXISTS') {
          res.status(409).json({ error: 'A store or owner with this email already exists.', field: 'email' });
          return;
        }
        if (err.message === 'INVALID_OWNER') {
          res.status(400).json({ error: 'Selected user is not a Store Owner.', field: 'ownerId' });
          return;
        }
      }
      console.error('Admin create store failed:', err);
      res.status(500).json({ error: 'Unable to create store.' });
    }
  });

  // Normal User routes
  app.get('/api/stores', requireAuth, requireRole([ROLES.NORMAL_USER]), (req: AuthenticatedRequest, res) => {
    const name = typeof req.query['name'] === 'string' ? req.query['name'].trim().toLowerCase() : '';
    const address = typeof req.query['address'] === 'string' ? req.query['address'].trim().toLowerCase() : '';
    const search = typeof req.query['search'] === 'string' ? req.query['search'].trim().toLowerCase() : '';
    const sortBy = typeof req.query['sortBy'] === 'string' ? req.query['sortBy'] : 'name';
    const sortDir = typeof req.query['sortDir'] === 'string' ? req.query['sortDir'] : 'asc';

    const stores = getStoresWithRatings(req.currentUser!.id).filter((s) => {
      if (search && !s.name.toLowerCase().includes(search) && !s.address.toLowerCase().includes(search)) {
        return false;
      }
      if (name && !s.name.toLowerCase().includes(name)) return false;
      if (address && !s.address.toLowerCase().includes(address)) return false;
      return true;
    });

    const sorted = sortRecords(stores as unknown as Record<string, unknown>[], sortBy, sortDir, [
      'name',
      'address',
      'overallRating',
      'userRating',
      'totalRatings',
    ]);
    res.json({ stores: sorted });
  });

  app.post('/api/stores/:storeId/rating', requireAuth, requireRole([ROLES.NORMAL_USER]), async (req: AuthenticatedRequest, res) => {
    try {
      const storeId = Number(req.params['storeId']);
      if (!Number.isInteger(storeId) || storeId <= 0) {
        res.status(400).json({ error: 'Invalid store ID.' });
        return;
      }
      const rawRating = Number(req.body?.rating);
      const ratingErr = validateRatingValue(rawRating);
      if (ratingErr) {
        res.status(400).json({ error: ratingErr, field: 'rating' });
        return;
      }

      const saved = await upsertRating({
        userId: req.currentUser!.id,
        storeId,
        rating: rawRating,
      });

      const updatedStore = getStoresWithRatings(req.currentUser!.id).find((s) => s.id === storeId) ?? null;
      res.json({ rating: saved, store: updatedStore });
    } catch (err) {
      if (err instanceof Error && err.message === 'STORE_NOT_FOUND') {
        res.status(404).json({ error: 'Store not found.' });
        return;
      }
      console.error('Submit rating failed:', err);
      res.status(500).json({ error: 'Unable to submit rating.' });
    }
  });

  // Store Owner routes
  app.get('/api/owner/dashboard', requireAuth, requireRole([ROLES.STORE_OWNER]), (req: AuthenticatedRequest, res) => {
    const dashboard = getStoreOwnerDashboard(req.currentUser!.id);
    if (!dashboard) {
      res.status(404).json({ error: 'Store owner account not found.' });
      return;
    }

    const sortBy = typeof req.query['sortBy'] === 'string' ? req.query['sortBy'] : 'updatedAt';
    const sortDir = typeof req.query['sortDir'] === 'string' ? req.query['sortDir'] : 'desc';
    const search = typeof req.query['search'] === 'string' ? req.query['search'].trim().toLowerCase() : '';

    const filteredRaters = search
      ? dashboard.raters.filter(
          (r) =>
            r.userName.toLowerCase().includes(search) ||
            r.userEmail.toLowerCase().includes(search) ||
            r.storeName.toLowerCase().includes(search),
        )
      : dashboard.raters;

    const sortedRaters = sortRecords(filteredRaters as unknown as Record<string, unknown>[], sortBy, sortDir, [
      'userName',
      'userEmail',
      'storeName',
      'rating',
      'updatedAt',
    ]);

    res.json({
      ...dashboard,
      raters: sortedRaters,
    });
  });

  // Vite middleware (dev) or static dist serving (prod)
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StorePulse server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
