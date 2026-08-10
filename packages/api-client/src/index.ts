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
  DashboardHabit,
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
export type { Habit, HabitLog } from './habits'
export { analyticsApi, habitsApi, notificationsApi } from './habits'
export { invitationsApi } from './invitations'
export type { CreateNoteInput, Note, NoteGraphData, UpdateNoteInput } from './notes'
export { notesApi } from './notes'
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
