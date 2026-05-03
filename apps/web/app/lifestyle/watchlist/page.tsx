"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Card } from "@repo/ui/components/card";
import { Skeleton } from "@repo/ui/components/skeleton";
import { watchlistApi, ApiError } from "@repo/api-client";
import type { MediaItem, WatchlistItem } from "@repo/api-client";

type Tab = "trending" | "watchlist" | "search";

// ─── Small presentational helpers ────────────────────────────────────────────

function StarRating({ value }: { value: number }) {
  const pct = Math.round((value / 10) * 100);
  return (
    <span className="text-xs text-muted-foreground tabular-nums">
      ★ {value.toFixed(1)}
      <span className="ml-1 opacity-50">({pct}%)</span>
    </span>
  );
}

function MediaBadge({ type }: { type: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-sm px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
        type === "movie" ? "bg-blue-500/15 text-blue-500" : "bg-purple-500/15 text-purple-500"
      }`}
    >
      {type === "movie" ? "Movie" : "TV"}
    </span>
  );
}

function Poster({ url, title }: { url: string | null; title: string }) {
  return url ? (
    <Image src={url} alt={title} fill className="object-cover" sizes="96px" />
  ) : (
    <div className="flex h-full min-h-[136px] items-center justify-center text-2xl text-muted-foreground">
      🎬
    </div>
  );
}

function CardSkeletons() {
  const ids = ["a", "b", "c", "d", "e"];
  return (
    <div className="flex flex-col gap-3">
      {ids.map((id) => (
        <div key={id} className="flex gap-0 overflow-hidden rounded-xl border">
          <Skeleton className="h-[136px] w-24 shrink-0 rounded-none" />
          <div className="flex flex-1 flex-col gap-2 p-4">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Media card (trending / search) ──────────────────────────────────────────

function MediaCard({
  item,
  inWatchlist,
  onAdd,
  onRemove,
  isPending,
}: {
  item: MediaItem;
  inWatchlist: boolean;
  onAdd: (item: MediaItem) => void;
  onRemove: (tmdbId: number, mediaType: string) => void;
  isPending: boolean;
}) {
  return (
    <Card className="flex flex-row gap-0 overflow-hidden py-0">
      <div className="relative w-24 shrink-0 bg-muted">
        <Poster url={item.posterUrl} title={item.title} />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <span className="font-semibold leading-tight">{item.title}</span>
            <div className="flex items-center gap-2">
              <MediaBadge type={item.mediaType} />
              {item.releaseDate && (
                <span className="text-xs text-muted-foreground">
                  {item.releaseDate.slice(0, 4)}
                </span>
              )}
              <StarRating value={item.voteAverage} />
            </div>
          </div>
          <Button
            size="sm"
            variant={inWatchlist ? "outline" : "default"}
            disabled={isPending}
            className="shrink-0 text-xs"
            onClick={() => (inWatchlist ? onRemove(item.id, item.mediaType) : onAdd(item))}
          >
            {inWatchlist ? "Remove" : "+ Add"}
          </Button>
        </div>
        {item.overview && (
          <p className="line-clamp-2 text-sm text-muted-foreground">{item.overview}</p>
        )}
      </div>
    </Card>
  );
}

// ─── Watchlist card ───────────────────────────────────────────────────────────

function WatchlistCard({
  item,
  onRemove,
  isPending,
}: {
  item: WatchlistItem;
  onRemove: (tmdbId: number, mediaType: string) => void;
  isPending: boolean;
}) {
  return (
    <Card className="flex flex-row gap-0 overflow-hidden py-0">
      <div className="relative w-24 shrink-0 bg-muted">
        <Poster url={item.posterUrl} title={item.title} />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <span className="font-semibold leading-tight">{item.title}</span>
            <div className="flex items-center gap-2">
              <MediaBadge type={item.mediaType} />
              {item.releaseDate && (
                <span className="text-xs text-muted-foreground">
                  {item.releaseDate.slice(0, 4)}
                </span>
              )}
              <StarRating value={item.voteAverage} />
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={isPending}
            className="shrink-0 text-xs"
            onClick={() => onRemove(item.tmdbId, item.mediaType)}
          >
            Remove
          </Button>
        </div>
        {item.overview && (
          <p className="line-clamp-2 text-sm text-muted-foreground">{item.overview}</p>
        )}
      </div>
    </Card>
  );
}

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
    ...(submittedQuery || activeTab === "search"
      ? [{ key: "search" as Tab, label: "Search Results", count: searchResults.length }]
      : []),
  ];

  const isLoading =
    (activeTab === "trending" && loadingTrending) ||
    (activeTab === "watchlist" && loadingWatchlist) ||
    (activeTab === "search" && loadingSearch);

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-8">
      <div className="mb-6 flex flex-col gap-1">
        <h2 className="text-2xl font-bold tracking-tight">Watchlist</h2>
        <p className="text-sm text-muted-foreground">
          Browse trending titles, search, and manage your personal watchlist.
        </p>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="mb-6 flex gap-2">
        <Input
          placeholder="Search movies & TV shows..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="flex-1"
        />
        <Button type="submit" disabled={loadingSearch || !searchInput.trim()}>
          {loadingSearch ? "Searching…" : "Search"}
        </Button>
      </form>

      {/* Tabs */}
      <div className="mb-4 flex gap-1 border-b">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`relative px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? "text-foreground after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
            {tab.count !== undefined && tab.count > 0 && (
              <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      {isLoading ? (
        <CardSkeletons />
      ) : (
        <div className="flex flex-col gap-3">
          {activeTab === "trending" &&
            (trendingItems.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No trending items found.
              </p>
            ) : (
              trendingItems.map((item) => (
                <MediaCard
                  key={`${item.id}-${item.mediaType}`}
                  item={item}
                  inWatchlist={watchlistSet.has(`${item.id}-${item.mediaType}`)}
                  onAdd={handleAdd}
                  onRemove={handleRemove}
                  isPending={isMutatingKey(`${item.id}-${item.mediaType}`)}
                />
              ))
            ))}

          {activeTab === "watchlist" &&
            (watchlistItems.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Your watchlist is empty. Search or browse trending titles to add some.
              </p>
            ) : (
              watchlistItems.map((item) => (
                <WatchlistCard
                  key={item.tmdbId}
                  item={item}
                  onRemove={handleRemove}
                  isPending={isMutatingKey(`${item.tmdbId}-${item.mediaType}`)}
                />
              ))
            ))}

          {activeTab === "search" &&
            (searchResults.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No results found. Try a different query.
              </p>
            ) : (
              searchResults.map((item) => (
                <MediaCard
                  key={`${item.id}-${item.mediaType}`}
                  item={item}
                  inWatchlist={watchlistSet.has(`${item.id}-${item.mediaType}`)}
                  onAdd={handleAdd}
                  onRemove={handleRemove}
                  isPending={isMutatingKey(`${item.id}-${item.mediaType}`)}
                />
              ))
            ))}
        </div>
      )}
    </div>
  );
}
