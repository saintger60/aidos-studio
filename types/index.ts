// ---------------------------------------------------------------------------
// API response envelope
// ---------------------------------------------------------------------------

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

// ---------------------------------------------------------------------------
// Domain types
// ---------------------------------------------------------------------------

export type UserRole = 'admin' | 'member' | 'viewer';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Session {
  user: Pick<User, 'id' | 'name' | 'email' | 'role' | 'avatarUrl'>;
  expiresAt: string;
}

// ---------------------------------------------------------------------------
// Utility types
// ---------------------------------------------------------------------------

/** Makes every property in T optional and nullable */
export type Nullable<T> = { [K in keyof T]: T[K] | null };

/** Strips `id`, `createdAt`, and `updatedAt` — used for creation payloads */
export type CreatePayload<T> = Omit<T, 'id' | 'createdAt' | 'updatedAt'>;

/** Strips `id`, `createdAt`, and `updatedAt` and makes remainder partial */
export type UpdatePayload<T> = Partial<Omit<T, 'id' | 'createdAt' | 'updatedAt'>>;

/** Opaque ID brand — prevents mixing different entity IDs */
export type BrandedId<Brand extends string> = string & { readonly __brand: Brand };

export type UserId = BrandedId<'UserId'>;
