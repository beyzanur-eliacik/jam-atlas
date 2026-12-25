export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let csrfTokenMemory: string | null = null;

export function setCsrfToken(token: string | null): void {
  csrfTokenMemory = token;
}

export async function ensureCsrfToken(): Promise<string> {
  if (csrfTokenMemory) {
    return csrfTokenMemory;
  }
  const res = await fetch('/api/auth/csrf', { credentials: 'include' });
  if (!res.ok) {
    throw new ApiClientError('CSRF anahtarı alınamadı.', res.status, 'CSRF_ERROR');
  }
  const data = (await res.json()) as { csrfToken: string };
  csrfTokenMemory = data.csrfToken;
  return csrfTokenMemory;
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
    body?: unknown;
  } = {},
): Promise<T> {
  const method = options.method ?? 'GET';
  const headers: Record<string, string> = {};
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  if (options.body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  if (method !== 'GET') {
    headers['X-CSRF-Token'] = await ensureCsrfToken();
  }

  const res = await fetch(path, {
    method,
    credentials: 'include',
    headers,
    ...(options.body !== undefined
      ? { body: isFormData ? (options.body as FormData) : JSON.stringify(options.body) }
      : {}),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    error?: { code?: string; message?: string };
    csrfToken?: string;
  };

  if (payload.csrfToken) {
    csrfTokenMemory = payload.csrfToken;
  }

  if (!res.ok) {
    throw new ApiClientError(
      payload.error?.message ?? 'İşlem sırasında bir hata oluştu.',
      res.status,
      payload.error?.code ?? 'UNKNOWN_ERROR',
    );
  }

  return payload as T;
}
