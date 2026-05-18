"use client";
import { idbPersister, queryClient } from "@repo/api-client";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { ThemeStoreProvider } from "@/lib/theme-store";

const ONE_DAY_MS = 1000 * 60 * 60 * 24;

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister: idbPersister,
        maxAge: ONE_DAY_MS, // evict persisted cache older than 24 h
        buster: "", // bump this string to invalidate all persisted caches on deploy
      }}
    >
      <ThemeStoreProvider>{children}</ThemeStoreProvider>
    </PersistQueryClientProvider>
  );
}
