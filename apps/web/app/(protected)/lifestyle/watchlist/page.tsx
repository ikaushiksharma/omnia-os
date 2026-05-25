"use client";

import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { watchlistApi, ApiError } from "@repo/api-client";
import type { MediaItem, WatchlistItem, WatchlistResponse } from "@repo/api-client";
import { MediaCard, CardSkeletons } from "@/components/lifestyle/watchlist/media-card";
import { ShareWatchlistButton } from "@/components/lifestyle/watchlist/share-watchlist-sheet";

type Tab = "trending" | "watchlist" | "shared" | "search";

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function WatchlistPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>("trending");
  const [searchInput, setSearchInput] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");

  // ── Queries ──────────────────────────────────────────────────────────────

  const { data: trendingItems = [], isLoading: loadingTrending } = useQuery({
    queryKey: ["trending"],
    queryFn: watchlistApi.getTrending,
    staleTime: 1000 * 60 * 60 * 24,
  });

  const { data: watchlistItems = [], isLoading: loadingWatchlist } = useQuery({
    queryKey: ["watchlist"],
    queryFn: watchlistApi.getWatchlist,
  });

  const { data: watchlistInfo } = useQuery({
    queryKey: ["watchlist", "info"],
    queryFn: watchlistApi.getInfo,
  });

  const { data: sharedWatchlists = [], isLoading: loadingShared } = useQuery({
    queryKey: ["watchlist", "shared"],
    queryFn: watchlistApi.getShared,
    enabled: activeTab === "shared",
  });

  const { data: searchData, isLoading: loadingSearch } = useQuery({
    queryKey: ["search", submittedQuery],
    queryFn: () => watchlistApi.search(submittedQuery),
    enabled: !!submittedQuery,
  });

  const searchResults = searchData?.results ?? [];

  // ── Mutations ─────────────────────────────────────────────────────────────

  const addMutation = useMutation({
    mutationFn: watchlistApi.add,
    onSuccess: (saved) => {
      queryClient.setQueryData<WatchlistItem[]>(["watchlist"], (prev = []) => [saved, ...prev]);
      toast.success(`Added "${saved.title}" to your watchlist`);
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to add item");
    },
  });

  const removeMutation = useMutation({
    mutationFn: ({ tmdbId, mediaType }: { tmdbId: number; mediaType: string }) =>
      watchlistApi.remove(tmdbId, mediaType),
    onSuccess: (_, { tmdbId, mediaType }) => {
      queryClient.setQueryData<WatchlistItem[]>(["watchlist"], (prev = []) =>
        prev.filter((w) => !(w.tmdbId === tmdbId && w.mediaType === mediaType)),
      );
      toast.success("Removed from watchlist");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to remove item");
    },
  });

  // ── Helpers ───────────────────────────────────────────────────────────────

  const watchlistSet = new Set(watchlistItems.map((w) => `${w.tmdbId}-${w.mediaType}`));

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    setSubmittedQuery(q);
    setActiveTab("search");
  };

  const handleAdd = (item: MediaItem) =>
    addMutation.mutate({
      tmdbId: item.id,
      mediaType: item.mediaType,
      title: item.title,
      overview: item.overview,
      posterUrl: item.posterUrl ?? null,
      backdropUrl: item.backdropUrl ?? null,
      voteAverage: item.voteAverage,
      voteCount: item.voteCount,
      popularity: item.popularity,
      releaseDate: item.releaseDate ?? null,
      originalLanguage: item.originalLanguage,
      adult: item.adult,
      genreIds: item.genreIds,
    });

  const handleRemove = (tmdbId: number, mediaType: string) =>
    removeMutation.mutate({ tmdbId, mediaType });

  const isMutatingKey = (key: string) =>
    (addMutation.isPending &&
      addMutation.variables &&
      `${addMutation.variables.tmdbId}-${addMutation.variables.mediaType}` === key) ||
    (removeMutation.isPending &&
      removeMutation.variables &&
      `${removeMutation.variables.tmdbId}-${removeMutation.variables.mediaType}` === key);

  // ── Tabs ──────────────────────────────────────────────────────────────────

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "trending", label: "Trending" },
    { key: "watchlist", label: "My Watchlist", count: watchlistItems.length },
    { key: "shared", label: "Shared with me", count: sharedWatchlists.length || undefined },
    ...(submittedQuery || activeTab === "search"
      ? [{ key: "search" as Tab, label: "Search Results", count: searchResults.length }]
      : []),
  ];

  const isLoading =
    (activeTab === "trending" && loadingTrending) ||
    (activeTab === "watchlist" && loadingWatchlist) ||
    (activeTab === "shared" && loadingShared) ||
    (activeTab === "search" && loadingSearch);

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-7xl px-2 py-6 sm:px-4 md:px-8">
      <div className="mb-6 flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold tracking-tight">Watchlist</h2>
          {watchlistInfo && (
            <ShareWatchlistButton
              watchlistId={watchlistInfo.id}
              watchlistName={watchlistInfo.name}
            />
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          Browse trending titles, search, and manage your personal watchlist.
        </p>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="mb-8 flex gap-2 max-w-lg">
        <Input
          placeholder="Search movies & TV shows..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="flex-1 shadow-sm"
        />
        <Button type="submit" disabled={loadingSearch || !searchInput.trim()} className="shadow-sm">
          {loadingSearch ? "Searching…" : "Search"}
        </Button>
      </form>

      {/* Tabs */}
      <div className="mb-6 flex gap-2 border-b">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`relative px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? "text-foreground after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-t-lg"
            }`}
          >
            {tab.label}
            {tab.count !== undefined && tab.count > 0 && (
              <span
                className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  activeTab === tab.key
                    ? "bg-foreground text-background"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="pb-10">
        {isLoading ? (
          <CardSkeletons />
        ) : (
          <div>
            {activeTab === "trending" &&
              (trendingItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <span className="text-4xl mb-4">🍿</span>
                  <h3 className="text-lg font-semibold">No trending items found</h3>
                  <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                    We couldn't load the trending movies and TV shows at this time.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                  {trendingItems.map((item) => (
                    <MediaCard
                      key={`${item.id}-${item.mediaType}`}
                      item={item}
                      inWatchlist={watchlistSet.has(`${item.id}-${item.mediaType}`)}
                      onAdd={() => handleAdd(item)}
                      onRemove={() => handleRemove(item.id, item.mediaType)}
                      isPending={isMutatingKey(`${item.id}-${item.mediaType}`)}
                    />
                  ))}
                </div>
              ))}

            {activeTab === "watchlist" &&
              (watchlistItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <span className="text-4xl mb-4">👀</span>
                  <h3 className="text-lg font-semibold">Your watchlist is empty</h3>
                  <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                    Search or browse trending titles to add them to your watchlist and keep track of
                    what to watch next.
                  </p>
                  <Button
                    variant="outline"
                    className="mt-6"
                    onClick={() => setActiveTab("trending")}
                  >
                    Browse Trending
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                  {watchlistItems.map((item) => (
                    <MediaCard
                      key={`${item.tmdbId}-${item.mediaType}`}
                      item={{
                        id: item.tmdbId,
                        mediaType: item.mediaType,
                        title: item.title,
                        overview: item.overview,
                        posterUrl: item.posterUrl,
                        releaseDate: item.releaseDate,
                        voteAverage: item.voteAverage,
                      }}
                      inWatchlist={true}
                      onRemove={() => handleRemove(item.tmdbId, item.mediaType)}
                      isPending={isMutatingKey(`${item.tmdbId}-${item.mediaType}`)}
                    />
                  ))}
                </div>
              ))}

            {activeTab === "shared" &&
              (sharedWatchlists.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <span className="text-4xl mb-4">🤝</span>
                  <h3 className="text-lg font-semibold">No shared watchlists yet</h3>
                  <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                    When someone shares their watchlist with you and you accept, it will appear
                    here.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-10">
                  {sharedWatchlists.map((wl: WatchlistResponse) => (
                    <div key={wl.id}>
                      <div className="mb-3 flex items-baseline gap-2">
                        <h3 className="text-base font-semibold">{wl.name}</h3>
                        <span className="text-xs text-muted-foreground">
                          shared by {wl.user.name}
                        </span>
                      </div>
                      {wl.items.length === 0 ? (
                        <p className="text-sm text-muted-foreground">This watchlist is empty.</p>
                      ) : (
                        <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                          {wl.items.map((item) => (
                            <MediaCard
                              key={`${item.tmdbId}-${item.mediaType}`}
                              item={{
                                id: item.tmdbId,
                                mediaType: item.mediaType,
                                title: item.title,
                                overview: item.overview,
                                posterUrl: item.posterUrl,
                                releaseDate: item.releaseDate,
                                voteAverage: item.voteAverage,
                              }}
                              inWatchlist={watchlistSet.has(`${item.tmdbId}-${item.mediaType}`)}
                              onAdd={() =>
                                handleAdd({
                                  id: item.tmdbId,
                                  mediaType: item.mediaType,
                                  title: item.title,
                                  overview: item.overview,
                                  posterUrl: item.posterUrl,
                                  backdropUrl: item.backdropUrl,
                                  releaseDate: item.releaseDate,
                                  voteAverage: item.voteAverage,
                                  voteCount: item.voteCount,
                                  popularity: item.popularity,
                                  originalLanguage: item.originalLanguage,
                                  adult: item.adult,
                                  genreIds: item.genreIds,
                                })
                              }
                              onRemove={() => handleRemove(item.tmdbId, item.mediaType)}
                              isPending={isMutatingKey(`${item.tmdbId}-${item.mediaType}`)}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ))}

            {activeTab === "search" &&
              (searchResults.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <span className="text-4xl mb-4">🔍</span>
                  <h3 className="text-lg font-semibold">No results found</h3>
                  <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                    We couldn't find any movies or TV shows matching your search query. Try a
                    different term.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                  {searchResults.map((item) => (
                    <MediaCard
                      key={`${item.id}-${item.mediaType}`}
                      item={item}
                      inWatchlist={watchlistSet.has(`${item.id}-${item.mediaType}`)}
                      onAdd={() => handleAdd(item)}
                      onRemove={() => handleRemove(item.id, item.mediaType)}
                      isPending={isMutatingKey(`${item.id}-${item.mediaType}`)}
                    />
                  ))}
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
