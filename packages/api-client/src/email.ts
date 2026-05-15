import { apiFetch } from "./client";

export interface EmailSummary {
  id: string;
  messageId: string;
  threadId: string;
  subject: string;
  fromEmail: string;
  fromName: string | null;
  snippet: string;
  date: string;
  isRead: boolean;
  isStarred: boolean;
  labels: string[];
  urgency: "urgent" | "normal" | "low" | null;
  aiCategory: string | null;
  aiReason: string | null;
}

export interface EmailListResponse {
  total: number;
  page: number;
  pageSize: number;
  items: EmailSummary[];
}

export interface EmailMessage {
  messageId: string | null;
  threadId: string | null;
  subject: string;
  from: string;
  to: string;
  date: string | null;
  snippet?: string | null;
  body: string;
  labelIds: string[];
}

export interface EmailThread {
  threadId: string | null;
  historyId: string | null;
  messages: EmailMessage[] | undefined;
}

export interface SendEmailInput {
  to: string;
  subject: string;
  body: string;
  threadId?: string;
  inReplyTo?: string;
}

export const emailApi = {
  list: (params?: { page?: number; pageSize?: number; urgency?: string }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    if (params?.urgency) qs.set("urgency", params.urgency);
    const query = qs.toString();
    return apiFetch<EmailListResponse>(`/communications/emails${query ? `?${query}` : ""}`, {
      credentials: "include",
    });
  },

  sync: () =>
    apiFetch<{ synced: number }>("/communications/emails/sync", {
      method: "POST",
      credentials: "include",
    }),

  triage: () =>
    apiFetch<{ triaged: number }>("/communications/emails/triage", {
      method: "POST",
      credentials: "include",
    }),

  send: (input: SendEmailInput) =>
    apiFetch("/communications/emails/send", {
      method: "POST",
      credentials: "include",
      body: JSON.stringify(input),
    }),

  getThread: (threadId: string) =>
    apiFetch<EmailThread>(`/communications/emails/thread/${threadId}`, {
      credentials: "include",
    }),

  getMessage: (messageId: string) =>
    apiFetch<EmailMessage>(`/communications/emails/${messageId}`, {
      credentials: "include",
    }),

  markRead: (messageId: string, isRead: boolean) =>
    apiFetch(`/communications/emails/${messageId}/read`, {
      method: "PATCH",
      credentials: "include",
      body: JSON.stringify({ isRead }),
    }),

  toggleStar: (messageId: string, starred: boolean) =>
    apiFetch(`/communications/emails/${messageId}/star`, {
      method: "PATCH",
      credentials: "include",
      body: JSON.stringify({ starred }),
    }),
};
