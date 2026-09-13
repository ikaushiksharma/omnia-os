import { apiFetch } from './client'

export interface UserProfile {
  id: string
  name: string
  email: string
  username: string | null
  image: string | null
  timezone: string | null
}

export interface UpdateProfileInput {
  timezone?: string
  name?: string
}

export const userApi = {
  me: () => apiFetch<UserProfile>('/user/me'),
  updateProfile: (dto: UpdateProfileInput) =>
    apiFetch<UserProfile>('/user/profile', { method: 'PATCH', body: JSON.stringify(dto) })
}
