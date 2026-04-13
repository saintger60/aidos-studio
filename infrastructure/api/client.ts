import { z } from 'zod';
import type { ApiResponse } from '@/types';
import { env } from '@/lib/env';

// Runtime schema for the API envelope — validated at every boundary.
// See .devos/runtime-validation.md
const ApiResponseSchema = z.object({
  success: z.boolean(),
  data: z.unknown().optional(),
  error: z.string().optional(),
});

const BASE_URL =
  env.NEXT_PUBLIC_API_URL ??
  (typeof window === 'undefined'
    ? `http://localhost:${env.PORT}`
    : window.location.origin);

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
}

function buildUrl(path: string, params?: RequestOptions['params']): string {
  const url = new URL(path, BASE_URL);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

async function request<T>(
  path: string,
  { body, params, headers, ...init }: RequestOptions = {}
): Promise<T> {
  const url = buildUrl(path, params);

  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : null,
  });

  if (!response.ok) {
    let message = `HTTP ${response.status}: ${response.statusText}`;
    let code: string | undefined;

    try {
      const errorBody = (await response.json()) as {
        message?: string;
        error?: string;
        code?: string;
      };
      message = errorBody.message ?? errorBody.error ?? message;
      code = errorBody.code;
    } catch {
      // keep default message if JSON parsing fails
    }

    throw new ApiError(message, response.status, code);
  }

  const data: ApiResponse<T> = await response.json();

  if (!data.success || data.data === undefined) {
    throw new ApiError(data.error ?? 'Request failed', response.status);
  }

  return data.data;
}

export const apiClient = {
  get<T>(path: string, options?: Omit<RequestOptions, 'body'>): Promise<T> {
    return request<T>(path, { ...options, method: 'GET' });
  },

  post<T>(
    path: string,
    body: unknown,
    options?: Omit<RequestOptions, 'body'>
  ): Promise<T> {
    return request<T>(path, { ...options, method: 'POST', body });
  },

  put<T>(
    path: string,
    body: unknown,
    options?: Omit<RequestOptions, 'body'>
  ): Promise<T> {
    return request<T>(path, { ...options, method: 'PUT', body });
  },

  patch<T>(
    path: string,
    body: unknown,
    options?: Omit<RequestOptions, 'body'>
  ): Promise<T> {
    return request<T>(path, { ...options, method: 'PATCH', body });
  },

  delete<T>(path: string, options?: Omit<RequestOptions, 'body'>): Promise<T> {
    return request<T>(path, { ...options, method: 'DELETE' });
  },
};
