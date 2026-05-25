import { apiFetch } from "./client";
import type { InvitationResponse } from "./watchlist";

export const invitationsApi = {
  getPending: () => apiFetch<InvitationResponse[]>("/lifestyle/invitations"),

  accept: (id: string) =>
    apiFetch<InvitationResponse>(`/lifestyle/invitations/${id}/accept`, { method: "POST" }),

  reject: (id: string) =>
    apiFetch<InvitationResponse>(`/lifestyle/invitations/${id}/reject`, { method: "POST" }),
};
