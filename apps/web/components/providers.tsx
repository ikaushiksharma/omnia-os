"use client";
import React from "react";
import { idbPersister, queryClient } from "@repo/api-client";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";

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
      {children}
    </PersistQueryClientProvider>
  );
}
