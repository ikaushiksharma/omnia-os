export type { CalendarEvent } from './calendar'
export { calendarApi } from './calendar'
export { ApiError, apiFetch } from './client'
export type {
  ActivityMetric,
  ActivityPoint,
  ActivityResponse,
  ActivityTrends,
  AgendaEntry,
  DailyBriefing,
  DashboardData,
  DashboardProject,
  HeatmapDay,
  MetricTrend,
  TaskPriority
} from './dashboard'
export { dashboardApi } from './dashboard'
export type {
  EmailListResponse,
  EmailMessage,
  EmailSummary,
  EmailThread,
  SendEmailInput
} from './email'
export { emailApi } from './email'
export type { DailyFocusStats, FocusSession, SessionType } from './focus'
export { focusApi } from './focus'
export type {
  CreateHabitInput,
  Habit,
  HabitAnalyticsOverview,
  HabitDay,
  HabitDayItem,
  HabitInsight,
  HabitLog,
  HabitLogResult,
  HabitReminder,
  HabitStatsResponse,
  RemindersResponse,
  UpdateHabitInput,
  UpsertLogInput
} from './habits'
export { habitAnalyticsApi, habitsApi, notificationsApi } from './habits'
export { invitationsApi } from './invitations'
export type {
  BulkNoteAction,
  CreateNoteInput,
  Note,
  NoteCounts,
  NoteFolder,
  NoteGraph,
  NoteListParams,
  NotePage,
  NoteRef,
  NoteSearchHit,
  NoteSummary,
  NoteVersion,
  NoteVersionSummary,
  UpdateNoteInput
} from './notes'
export {
  isConflict,
  isNetworkError,
  NOTE_HIGHLIGHT_END,
  NOTE_HIGHLIGHT_START,
  notesApi
} from './notes'
export { idbPersister, queryClient } from './query-client'
export type { SearchCategory, SearchReference, SearchResponse } from './search'
export { searchApi } from './search'
export type {
  CalendarTask,
  Column,
  CreateColumnInput,
  CreateProjectInput,
  CreateQuickTaskInput,
  CreateTaskInput,
  MoveTaskInput,
  Project,
  ProjectSummary,
  RecurrenceRule,
  Task,
  TaskWithProject,
  UpdateColumnInput,
  UpdateProjectInput,
  UpdateTaskInput
} from './tasks'
export { tasksApi } from './tasks'
export type { UpdateProfileInput, UserProfile } from './user'
export { userApi } from './user'
export type {
  AddToWatchlistInput,
  InvitationResponse,
  MediaItem,
  PaginatedMediaItems,
  PaginatedWatchlistDetail,
  PaginatedWatchlistItems,
  SetItemListsInput,
  SharedWatchlistMeta,
  WatchItemStatus,
  WatchlistInfo,
  WatchlistItem,
  WatchlistItemRef,
  WatchlistKey,
  WatchlistListItem,
  WatchlistOwner,
  WatchlistQueryParams,
  WatchlistResponse,
  WatchlistStatusCounts
} from './watchlist'
export { watchlistApi } from './watchlist'
