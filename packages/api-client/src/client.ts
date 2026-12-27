import axios from 'axios'

// All requests are relative so they route through the Next.js rewrite:
//   /api/:path*  →  ${NEXT_PUBLIC_API_BASE_URL}/api/:path*
// This keeps everything same-origin in the browser (SameSite=Lax cookies work
// without any CORS cookie workarounds).
const API_BASE = '/api'
export const SESSION_ENDED = 'omnia:session-ended'

export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly path?: string
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

interface ApiSuccessResponse<T> {
  success: true
  data: T
  timestamp: string
}

interface ApiErrorResponse {
  success: false
  statusCode: number
  message: string
  timestamp: string
  path: string
}

type ApiResponseEnvelope<T> = ApiSuccessResponse<T> | ApiErrorResponse

const apiClient = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(SESSION_ENDED))
        const here = window.location.pathname + window.location.search
        window.location.href = `/auth/sign-in?callbackURL=${encodeURIComponent(here)}`
      }
    }
    return Promise.reject(error)
  }
)

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    const res = await apiClient.request<ApiResponseEnvelope<T>>({
      url: path,
      method: init?.method || 'GET',
      headers: init?.headers ? Object.fromEntries(new Headers(init.headers)) : undefined,
      data: init?.body
    })

    // 204 No Content — no body to parse
    if (res.status === 204) {
      return undefined as T
    }

    const envelope = res.data

    if (envelope && typeof envelope === 'object' && 'success' in envelope && !envelope.success) {
      throw new ApiError(envelope.statusCode, envelope.message, envelope.path)
    }

    // In case the envelope structure is bypassed (e.g. standard axios response)
    if (envelope && typeof envelope === 'object' && 'success' in envelope && envelope.success) {
      return envelope.data
    }

    return envelope as unknown as T
  } catch (error) {
    if (error instanceof ApiError) {
      throw error
    }
    if (axios.isAxiosError(error) && error.response?.data) {
      const envelope = error.response.data as ApiErrorResponse
      if (envelope && typeof envelope === 'object' && 'success' in envelope && !envelope.success) {
        throw new ApiError(
          envelope.statusCode || error.response.status,
          envelope.message || error.message,
          envelope.path
        )
      }
    }
    throw error
  }
}
