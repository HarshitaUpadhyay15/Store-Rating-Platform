export const ROLES = {
  SYSTEM_ADMIN: 'SYSTEM_ADMIN',
  NORMAL_USER: 'NORMAL_USER',
  STORE_OWNER: 'STORE_OWNER',
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<UserRole, string> = {
  SYSTEM_ADMIN: 'System Administrator',
  NORMAL_USER: 'Normal User',
  STORE_OWNER: 'Store Owner',
};

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  address: string;
  role: UserRole;
  createdAt: string;
}

export interface UserDetail extends PublicUser {
  ownedStores?: Array<{
    id: number;
    name: string;
    email: string;
    address: string;
    averageRating: number | null;
    totalRatings: number;
  }>;
  overallStoreRating?: number | null;
}

export interface StoreListing {
  id: number;
  name: string;
  email: string;
  address: string;
  ownerId: number | null;
  ownerName: string | null;
  overallRating: number | null;
  totalRatings: number;
  userRating: number | null;
  createdAt: string;
}

export interface StoreRatingEntry {
  id: number;
  storeId: number;
  storeName: string;
  userId: number;
  userName: string;
  userEmail: string;
  userAddress: string;
  rating: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminStats {
  totalUsers: number;
  totalStores: number;
  totalRatings: number;
}

export const NAME_MIN_LENGTH = 20;
export const NAME_MAX_LENGTH = 60;
export const ADDRESS_MAX_LENGTH = 400;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 16;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UPPERCASE_REGEX = /[A-Z]/;
const SPECIAL_CHAR_REGEX = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/;

export function validateName(name: unknown): string | null {
  if (typeof name !== 'string') return 'Name is required.';
  const trimmed = name.trim();
  if (trimmed.length < NAME_MIN_LENGTH) {
    return `Name must be at least ${NAME_MIN_LENGTH} characters (${trimmed.length}/${NAME_MIN_LENGTH}).`;
  }
  if (trimmed.length > NAME_MAX_LENGTH) {
    return `Name must not exceed ${NAME_MAX_LENGTH} characters (${trimmed.length}/${NAME_MAX_LENGTH}).`;
  }
  return null;
}

export function validateEmail(email: unknown): string | null {
  if (typeof email !== 'string') return 'Email is required.';
  const trimmed = email.trim();
  if (!trimmed) return 'Email is required.';
  if (trimmed.length > 255) return 'Email must not exceed 255 characters.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Please enter a valid email address.';
  return null;
}

export function validateAddress(address: unknown): string | null {
  if (typeof address !== 'string') return 'Address is required.';
  const trimmed = address.trim();
  if (!trimmed) return 'Address is required.';
  if (trimmed.length > ADDRESS_MAX_LENGTH) {
    return `Address must not exceed ${ADDRESS_MAX_LENGTH} characters (${trimmed.length}/${ADDRESS_MAX_LENGTH}).`;
  }
  return null;
}

export function getPasswordChecks(password: string) {
  return {
    lengthValid: password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH,
    hasUppercase: UPPERCASE_REGEX.test(password),
    hasSpecialChar: SPECIAL_CHAR_REGEX.test(password),
  };
}

export function validatePassword(password: unknown): string | null {
  if (typeof password !== 'string') return 'Password is required.';
  if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
    return `Password must be ${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} characters.`;
  }
  if (!UPPERCASE_REGEX.test(password)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!SPECIAL_CHAR_REGEX.test(password)) {
    return 'Password must include at least one special character.';
  }
  return null;
}

export function validateRatingValue(rating: unknown): string | null {
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return 'Rating must be a whole number between 1 and 5.';
  }
  return null;
}
