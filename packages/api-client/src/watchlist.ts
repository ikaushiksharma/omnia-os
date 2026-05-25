import { apiFetch } from "./client";

export interface MediaItem {
  id: number;
  title: string;
  overview: string;
  mediaType: string;
  adult: boolean;
  originalLanguage: string;
  genreIds: number[];
  popularity: number;
  releaseDate: string | null;
  voteAverage: number;
  voteCount: number;
  posterUrl: string | null;
  backdropUrl: string | null;
}

export interface WatchlistItem {
  id: number;
  watchlistId: string;
  tmdbId: number;
  title: string;
  overview: string;
  mediaType: string;
  adult: boolean;
  originalLanguage: string;
  genreIds: number[];
  popularity: number;
  releaseDate: string | null;
  voteAverage: number;
  voteCount: number;
  posterUrl: string | null;
  backdropUrl: string | null;
  createdAt: string;
}

export interface WatchlistInfo {
  id: string;
  name: string;
}

export interface WatchlistOwner {
  id: string;
  name: string;
  email: string;
  image: string | null;
}

export interface WatchlistResponse {
  id: string;
  name: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  user: WatchlistOwner;
  items: WatchlistItem[];
}

export interface InvitationResponse {
  id: string;
  watchlistId: string;
  senderId: string;
  receiverId: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  createdAt: string;
  updatedAt: string;
  sender: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
  watchlist: {
    id: string;
    name: string;
  };
}

export interface PaginatedMediaItems {
  page: number;
  total_pages: number;
  total_results: number;
  results: MediaItem[];
}

export interface AddToWatchlistInput {
  tmdbId: number;
  mediaType: string;
  title: string;
  overview: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  voteAverage: number;
  voteCount: number;
  popularity: number;
  releaseDate: string | null;
  originalLanguage: string;
  adult: boolean;
  genreIds: number[];
}

export interface ImportWatchlistResult {
  imported: number;
  failed: string[];
  alreadyExists: string[];
}

export const watchlistApi = {
  getWatchlist: () => apiFetch<WatchlistItem[]>("/lifestyle/watchlist"),

  getInfo: () => apiFetch<WatchlistInfo>("/lifestyle/watchlist/mine"),

  getTrending: () => apiFetch<MediaItem[]>("/lifestyle/watchlist/trending"),

  search: (query: string, mediaType?: string, page = 1) => {
    const params = new URLSearchParams({ query, page: String(page) });
    if (mediaType) params.set("media_type", mediaType);
    return apiFetch<PaginatedMediaItems>(`/lifestyle/watchlist/search?${params}`);
  },

  getShared: () => apiFetch<WatchlistResponse[]>("/lifestyle/watchlist/shared"),

  getById: (id: string) => apiFetch<WatchlistResponse>(`/lifestyle/watchlist/${id}`),

  shareWatchlist: (watchlistId: string, email: string) =>
    apiFetch<InvitationResponse>(`/lifestyle/watchlist/${watchlistId}/share`, {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  add: (dto: AddToWatchlistInput) =>
    apiFetch<WatchlistItem>("/lifestyle/watchlist", {
      method: "POST",
      body: JSON.stringify(dto),
    }),

  import: (titles: string[]) =>
    apiFetch<ImportWatchlistResult>("/lifestyle/watchlist/import", {
      method: "POST",
      body: JSON.stringify({ titles }),
    }),

  remove: (tmdbId: number, mediaType: string) =>
    apiFetch<void>(`/lifestyle/watchlist/${tmdbId}/${mediaType}`, {
      method: "DELETE",
    }),
};
