// All requests are relative so they route through the Next.js rewrite:
//   /api/:path*  →  ${NEXT_PUBLIC_API_BASE_URL}/api/:path*
// This keeps everything same-origin in the browser (SameSite=Lax cookies work
// without any CORS cookie workarounds).
const API_BASE = "/api";

export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly path?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  timestamp: string;
}

interface ApiErrorResponse {
  success: false;
  statusCode: number;
  message: string;
  timestamp: string;
  path: string;
}

type ApiResponseEnvelope<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  // 204 No Content — no body to parse
  if (res.status === 204) {
    return undefined as T;
  }

  const envelope = (await res.json()) as ApiResponseEnvelope<T>;

  if (!envelope.success) {
    throw new ApiError(envelope.statusCode, envelope.message, envelope.path);
  }

  return envelope.data;
}
