export { ApiError, apiFetch } from "./client";
export { watchlistApi } from "./watchlist";
export type {
  MediaItem,
  WatchlistItem,
  WatchlistKey,
  WatchlistInfo,
  WatchlistListItem,
  WatchlistOwner,
  WatchlistResponse,
  WatchlistQueryParams,
  PaginatedWatchlistItems,
  PaginatedWatchlistDetail,
  SharedWatchlistMeta,
  InvitationResponse,
  PaginatedMediaItems,
  AddToWatchlistInput,
} from "./watchlist";
export { invitationsApi } from "./invitations";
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
export { tasksApi } from "./tasks";
export type {
  Task,
  TaskWithProject,
  CalendarTask,
  RecurrenceRule,
  Column,
  Project,
  ProjectSummary,
  CreateProjectInput,
  UpdateProjectInput,
  CreateColumnInput,
  UpdateColumnInput,
  CreateTaskInput,
  UpdateTaskInput,
  MoveTaskInput,
  CreateQuickTaskInput,
} from "./tasks";
export { dashboardApi } from "./dashboard";
export type { DashboardData } from "./dashboard";
export { queryClient, idbPersister } from "./query-client";
