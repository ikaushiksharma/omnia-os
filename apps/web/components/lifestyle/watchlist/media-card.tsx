import React from "react";
import Image from "next/image";
import { Plus, X } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Card } from "@repo/ui/components/card";
import { Skeleton } from "@repo/ui/components/skeleton";

export function StarRating({ value, className }: { value: number; className?: string }) {
  const pct = Math.round((value / 10) * 100);
  return (
    <span className={`text-xs tabular-nums ${className || "text-muted-foreground"}`}>
      ★ {value?.toFixed(1) || 0}
      <span className="ml-1 opacity-50">({pct}%)</span>
    </span>
  );
}

export function MediaBadge({ type }: { type: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide shadow-sm backdrop-blur-md ${
        type === "movie"
          ? "bg-blue-500/80 text-white border border-blue-400/30"
          : "bg-purple-500/80 text-white border border-purple-400/30"
      }`}
    >
      {type === "movie" ? "Movie" : "TV"}
    </span>
  );
}

export function Poster({ url, title }: { url: string | null; title: string }) {
  return url ? (
    <Image
      src={url}
      alt={title}
      fill
      className="object-cover h-full w-full transition-transform duration-500 group-hover:scale-105"
      sizes="(max-width: 768px) 50vw, (max-width: 1200px) 25vw, 20vw"
    />
  ) : (
    <div className="flex h-full w-full items-center justify-center text-2xl text-muted-foreground bg-muted transition-transform duration-500 group-hover:scale-105">
      🎬
    </div>
  );
}

export function MediaCard({
  item,
  inWatchlist,
  onAdd,
  onRemove,
  isPending,
}: {
  item: {
    id: number;
    mediaType: string;
    title: string;
    overview?: string | null;
    posterUrl?: string | null;
    releaseDate?: string | null;
    voteAverage: number;
  };
  inWatchlist: boolean;
  onAdd?: () => void;
  onRemove: () => void;
  isPending: boolean;
}) {
  return (
    <Card className="group relative h-full py-0 flex flex-col gap-0 rounded-lg overflow-hidden transition-all hover:shadow-xl hover:-translate-y-1 aspect-9/16">
      <div className="relative flex-1 w-full bg-muted overflow-hidden">
        <Poster url={item.posterUrl ?? null} title={item.title} />
        <div className="absolute top-2 left-2 z-10 flex flex-col gap-2">
          <MediaBadge type={item.mediaType} />
        </div>
        <div className="absolute top-2 right-2 z-30">
          <Button
            size="icon"
            variant={inWatchlist ? "secondary" : "default"}
            disabled={isPending}
            className="h-8 w-8 rounded-full shadow-md transition-opacity duration-300 sm:opacity-0 sm:group-hover:opacity-100 opacity-100"
            onClick={(e) => {
              e.preventDefault();
              inWatchlist ? onRemove() : onAdd?.();
            }}
          >
            {inWatchlist ? <X className="h-4 w-4 text-white" /> : <Plus className="h-4 w-4" />}
            <span className="sr-only">{inWatchlist ? "Remove" : "Add to Watchlist"}</span>
          </Button>
        </div>
        <div className="absolute inset-0 bg-black/60 opacity-0 transition-opacity duration-300 group-hover:opacity-100 flex flex-col justify-end p-3 z-20 pointer-events-none">
          {item.overview && (
            <p className="line-clamp-6 text-xs leading-relaxed text-white/90 drop-shadow-sm">
              {item.overview}
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-col justify-between p-3 gap-1 bg-card">
        <span className="font-semibold leading-tight line-clamp-2 min-h-10" title={item.title}>
          {item.title}
        </span>
        <div className="flex justify-between items-center mt-1">
          {item.releaseDate ? (
            <span className="text-xs text-muted-foreground">{item.releaseDate.slice(0, 4)}</span>
          ) : (
            <span className="text-xs text-muted-foreground">N/A</span>
          )}
          <StarRating value={item.voteAverage} />
        </div>
      </div>
    </Card>
  );
}

export function CardSkeletons() {
  const ids = Array.from({ length: 10 }, (_, i) => i);
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
      {ids.map((id) => (
        <Card
          key={id}
          className="h-full py-0 flex flex-col gap-0 rounded-lg overflow-hidden aspect-9/16"
        >
          <Skeleton className="flex-1 w-full rounded-none" />
          <div className="flex flex-col p-3 gap-2 bg-card">
            <div className="flex flex-col gap-1">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
            <div className="flex justify-between items-center mt-1">
              <Skeleton className="h-3 w-8" />
              <Skeleton className="h-3 w-16" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
