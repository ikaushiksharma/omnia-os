import { ApiError, apiFetch } from './client'
import type { InvitationResponse } from './watchlist'

export const invitationsApi = {
  getPending: async () => {
    const path = '/lifestyle/invitations'
    const invitations = await apiFetch<InvitationResponse[]>(path)
    if (!Array.isArray(invitations)) {
      throw new ApiError(502, 'Unexpected response while loading invitations', path)
    }
    return invitations
  },

  accept: (id: string) =>
    apiFetch<InvitationResponse>(`/lifestyle/invitations/${id}/accept`, { method: 'POST' }),

  reject: (id: string) =>
    apiFetch<InvitationResponse>(`/lifestyle/invitations/${id}/reject`, { method: 'POST' })
}
