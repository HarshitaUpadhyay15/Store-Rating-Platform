import fs from 'node:fs';
import path from 'node:path';
import type { PublicUser, StoreListing, StoreRatingEntry, UserDetail, UserRole } from '../shared/validation.ts';
import { ROLES } from '../shared/validation.ts';

export interface UserRecord {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  address: string;
  role: UserRole;
  tokenVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface StoreRecord {
  id: number;
  name: string;
  email: string;
  address: string;
  ownerId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface RatingRecord {
  id: number;
  userId: number;
  storeId: number;
  rating: number;
  createdAt: string;
  updatedAt: string;
}

interface DatabaseState {
  nextUserId: number;
  nextStoreId: number;
  nextRatingId: number;
  users: UserRecord[];
  stores: StoreRecord[];
  ratings: RatingRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'storepulse.json');

const EMPTY_STATE: DatabaseState = {
  nextUserId: 1,
  nextStoreId: 1,
  nextRatingId: 1,
  users: [],
  stores: [],
  ratings: [],
};

let memoryState: DatabaseState | null = null;
let writeQueue: Promise<void> = Promise.resolve();

function loadState(): DatabaseState {
  if (memoryState) return memoryState;
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<DatabaseState>;
      memoryState = {
        nextUserId: typeof parsed.nextUserId === 'number' ? parsed.nextUserId : 1,
        nextStoreId: typeof parsed.nextStoreId === 'number' ? parsed.nextStoreId : 1,
        nextRatingId: typeof parsed.nextRatingId === 'number' ? parsed.nextRatingId : 1,
        users: Array.isArray(parsed.users) ? parsed.users : [],
        stores: Array.isArray(parsed.stores) ? parsed.stores : [],
        ratings: Array.isArray(parsed.ratings) ? parsed.ratings : [],
      };
      return memoryState;
    }
  } catch (err) {
    console.error('Failed to load database file, initializing fresh store:', err);
  }
  memoryState = structuredClone(EMPTY_STATE);
  return memoryState;
}

async function persistState(state: DatabaseState): Promise<void> {
  writeQueue = writeQueue.then(async () => {
    await fs.promises.mkdir(DATA_DIR, { recursive: true });
    const tempFile = `${DB_FILE}.tmp`;
    await fs.promises.writeFile(tempFile, JSON.stringify(state, null, 2), 'utf8');
    await fs.promises.rename(tempFile, DB_FILE);
  });
  return writeQueue;
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    address: user.address,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function hasSystemAdmin(): boolean {
  const state = loadState();
  return state.users.some((u) => u.role === ROLES.SYSTEM_ADMIN);
}

export function findUserByEmail(email: string): UserRecord | undefined {
  const normalized = email.trim().toLowerCase();
  const state = loadState();
  return state.users.find((u) => u.email.toLowerCase() === normalized);
}

export function findUserById(id: number): UserRecord | undefined {
  const state = loadState();
  return state.users.find((u) => u.id === id);
}

export async function createUser(input: {
  name: string;
  email: string;
  passwordHash: string;
  address: string;
  role: UserRole;
}): Promise<UserRecord> {
  const state = loadState();
  const normalizedEmail = input.email.trim().toLowerCase();
  if (state.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw new Error('EMAIL_EXISTS');
  }
  const now = new Date().toISOString();
  const record: UserRecord = {
    id: state.nextUserId++,
    name: input.name.trim(),
    email: normalizedEmail,
    passwordHash: input.passwordHash,
    address: input.address.trim(),
    role: input.role,
    tokenVersion: 1,
    createdAt: now,
    updatedAt: now,
  };
  state.users.push(record);
  await persistState(state);
  return record;
}

export async function updateUserPasswordHash(userId: number, passwordHash: string): Promise<UserRecord | null> {
  const state = loadState();
  const user = state.users.find((u) => u.id === userId);
  if (!user) return null;
  user.passwordHash = passwordHash;
  user.tokenVersion += 1;
  user.updatedAt = new Date().toISOString();
  await persistState(state);
  return user;
}

export async function createStore(input: {
  name: string;
  email: string;
  address: string;
  ownerId: number | null;
}): Promise<StoreRecord> {
  const state = loadState();
  const normalizedEmail = input.email.trim().toLowerCase();
  if (state.stores.some((s) => s.email.toLowerCase() === normalizedEmail)) {
    throw new Error('STORE_EMAIL_EXISTS');
  }
  if (input.ownerId !== null) {
    const owner = state.users.find((u) => u.id === input.ownerId && u.role === ROLES.STORE_OWNER);
    if (!owner) {
      throw new Error('INVALID_OWNER');
    }
  }
  const now = new Date().toISOString();
  const store: StoreRecord = {
    id: state.nextStoreId++,
    name: input.name.trim(),
    email: normalizedEmail,
    address: input.address.trim(),
    ownerId: input.ownerId,
    createdAt: now,
    updatedAt: now,
  };
  state.stores.push(store);
  await persistState(state);
  return store;
}

export async function upsertRating(input: {
  userId: number;
  storeId: number;
  rating: number;
}): Promise<RatingRecord> {
  const state = loadState();
  const store = state.stores.find((s) => s.id === input.storeId);
  if (!store) {
    throw new Error('STORE_NOT_FOUND');
  }
  const now = new Date().toISOString();
  const existing = state.ratings.find((r) => r.userId === input.userId && r.storeId === input.storeId);
  if (existing) {
    existing.rating = input.rating;
    existing.updatedAt = now;
    await persistState(state);
    return existing;
  }
  const created: RatingRecord = {
    id: state.nextRatingId++,
    userId: input.userId,
    storeId: input.storeId,
    rating: input.rating,
    createdAt: now,
    updatedAt: now,
  };
  state.ratings.push(created);
  await persistState(state);
  return created;
}

export function getAdminStats() {
  const state = loadState();
  return {
    totalUsers: state.users.length,
    totalStores: state.stores.length,
    totalRatings: state.ratings.length,
  };
}

export function getStoresWithRatings(currentUserId: number | null): StoreListing[] {
  const state = loadState();
  return state.stores.map((store) => {
    const storeRatings = state.ratings.filter((r) => r.storeId === store.id);
    const totalRatings = storeRatings.length;
    const overallRating =
      totalRatings > 0
        ? Number((storeRatings.reduce((acc, r) => acc + r.rating, 0) / totalRatings).toFixed(2))
        : null;
    const userRatingRecord =
      currentUserId !== null
        ? storeRatings.find((r) => r.userId === currentUserId)
        : undefined;
    const owner = store.ownerId !== null ? state.users.find((u) => u.id === store.ownerId) : undefined;
    return {
      id: store.id,
      name: store.name,
      email: store.email,
      address: store.address,
      ownerId: store.ownerId,
      ownerName: owner ? owner.name : null,
      overallRating,
      totalRatings,
      userRating: userRatingRecord ? userRatingRecord.rating : null,
      createdAt: store.createdAt,
    };
  });
}

export function listAllUsers(filters?: {
  name?: string;
  email?: string;
  address?: string;
  role?: string;
}): PublicUser[] {
  const state = loadState();
  const nameFilter = filters?.name?.trim().toLowerCase() ?? '';
  const emailFilter = filters?.email?.trim().toLowerCase() ?? '';
  const addressFilter = filters?.address?.trim().toLowerCase() ?? '';
  const roleFilter = filters?.role?.trim() ?? '';

  return state.users
    .filter((u) => {
      if (nameFilter && !u.name.toLowerCase().includes(nameFilter)) return false;
      if (emailFilter && !u.email.toLowerCase().includes(emailFilter)) return false;
      if (addressFilter && !u.address.toLowerCase().includes(addressFilter)) return false;
      if (roleFilter && roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      return true;
    })
    .map(toPublicUser);
}

export function getUserDetailById(userId: number): UserDetail | null {
  const state = loadState();
  const user = state.users.find((u) => u.id === userId);
  if (!user) return null;

  const detail: UserDetail = toPublicUser(user);
  if (user.role === ROLES.STORE_OWNER) {
    const ownedStores = state.stores.filter(
      (s) => s.ownerId === user.id || s.email.toLowerCase() === user.email.toLowerCase(),
    );
    const allRatingsForOwner: number[] = [];
    detail.ownedStores = ownedStores.map((store) => {
      const storeRatings = state.ratings.filter((r) => r.storeId === store.id);
      for (const r of storeRatings) allRatingsForOwner.push(r.rating);
      const averageRating =
        storeRatings.length > 0
          ? Number((storeRatings.reduce((sum, r) => sum + r.rating, 0) / storeRatings.length).toFixed(2))
          : null;
      return {
        id: store.id,
        name: store.name,
        email: store.email,
        address: store.address,
        averageRating,
        totalRatings: storeRatings.length,
      };
    });
    detail.overallStoreRating =
      allRatingsForOwner.length > 0
        ? Number((allRatingsForOwner.reduce((a, b) => a + b, 0) / allRatingsForOwner.length).toFixed(2))
        : null;
  }

  return detail;
}

export function getStoreOwnerDashboard(ownerId: number) {
  const state = loadState();
  const owner = state.users.find((u) => u.id === ownerId);
  if (!owner) return null;

  const ownedStores = state.stores.filter(
    (s) => s.ownerId === owner.id || s.email.toLowerCase() === owner.email.toLowerCase(),
  );
  const storeIds = new Set(ownedStores.map((s) => s.id));
  const ratingsForOwner = state.ratings.filter((r) => storeIds.has(r.storeId));

  const averageRating =
    ratingsForOwner.length > 0
      ? Number((ratingsForOwner.reduce((sum, r) => sum + r.rating, 0) / ratingsForOwner.length).toFixed(2))
      : null;

  const distribution = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: ratingsForOwner.filter((r) => r.rating === stars).length,
  }));

  const raters: StoreRatingEntry[] = ratingsForOwner.map((r) => {
    const rater = state.users.find((u) => u.id === r.userId);
    const store = ownedStores.find((s) => s.id === r.storeId);
    return {
      id: r.id,
      storeId: r.storeId,
      storeName: store?.name ?? 'Store',
      userId: r.userId,
      userName: rater?.name ?? 'Unknown User',
      userEmail: rater?.email ?? '',
      userAddress: rater?.address ?? '',
      rating: r.rating,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  });

  const storesSummary = ownedStores.map((store) => {
    const sRatings = ratingsForOwner.filter((r) => r.storeId === store.id);
    const avg =
      sRatings.length > 0
        ? Number((sRatings.reduce((acc, r) => acc + r.rating, 0) / sRatings.length).toFixed(2))
        : null;
    return {
      id: store.id,
      name: store.name,
      email: store.email,
      address: store.address,
      averageRating: avg,
      totalRatings: sRatings.length,
    };
  });

  return {
    stores: storesSummary,
    averageRating,
    totalRatings: ratingsForOwner.length,
    distribution,
    raters,
  };
}
