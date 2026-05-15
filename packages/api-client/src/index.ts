export { ApiError, apiFetch } from "./client";
export { watchlistApi } from "./watchlist";
export type {
  MediaItem,
  WatchlistItem,
  PaginatedMediaItems,
  AddToWatchlistInput,
} from "./watchlist";
export { notesApi } from "./notes";
export type { Note, CreateNoteInput, UpdateNoteInput } from "./notes";
export { emailApi } from "./email";
export type {
  EmailSummary,
  EmailListResponse,
  EmailMessage,
  EmailThread,
  SendEmailInput,
} from "./email";
export { queryClient, idbPersister } from "./query-client";
