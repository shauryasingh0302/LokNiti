const API_URL = "";
const REQUEST_TIMEOUT_MS = 15_000;

export interface ApiErrorDetail {
  path: (string | number)[];
  message: string;
}

export class ApiError extends Error {
  status: number;
  details?: ApiErrorDetail[];

  constructor(status: number, message: string, details?: ApiErrorDetail[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }

  // Maps Zod validation issues (see apps/api's errorHandler) to a flat
  // { fieldName: message } map keyed by each issue's last path segment, so
  // forms can show errors next to the input that caused them.
  fieldErrors(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const issue of this.details ?? []) {
      const key = issue.path[issue.path.length - 1];
      if (key !== undefined) result[String(key)] = issue.message;
    }
    return result;
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const isFormData = init?.body instanceof FormData;
  let res: Response;
  try {
    const baseUrl = typeof window === "undefined" ? (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000") : API_URL;
    res = await fetch(`${baseUrl}${path}`, {
      ...init,
      credentials: "include",
      // FormData sets its own multipart Content-Type (with boundary) — never
      // override it, or the server can't parse the upload.
      headers: isFormData
        ? init?.headers
        : { "Content-Type": "application/json", ...init?.headers },
      cache: "no-store",
      signal: init?.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError") {
      throw new ApiError(0, "Request timed out");
    }
    throw new ApiError(0, "Network error — check your connection");
  }
  if (!res.ok) {
    let message = res.statusText;
    let details: ApiErrorDetail[] | undefined;
    try {
      const body = (await res.json()) as { error?: string; details?: ApiErrorDetail[] };
      if (body.error) message = body.error;
      if (Array.isArray(body.details)) details = body.details;
    } catch {
      // response wasn't JSON — fall back to statusText
    }
    throw new ApiError(res.status, message, details);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T>(path: string) => apiFetch<T>(path),
  post: <T>(path: string, body?: unknown) =>
    apiFetch<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  put: <T>(path: string, body?: unknown) =>
    apiFetch<T>(path, { method: "PUT", body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    apiFetch<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined }),
  upload: <T>(path: string, formData: FormData) =>
    apiFetch<T>(path, { method: "POST", body: formData }),
  delete: <T>(path: string) =>
    apiFetch<T>(path, { method: "DELETE" }),
};
