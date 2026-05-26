---
description: "Use when creating or modifying Next.js pages, components, layouts, or routes in apps/web. Covers App Router conventions, component patterns, data fetching with React Query, shadcn UI via @repo/ui, shared components via @repo/ui, and API client usage."
applyTo: "apps/web/**/*.{ts,tsx}"
---

# Next.js Standards — apps/web

## App Router Conventions

- Use the **App Router** exclusively — no Pages Router patterns.
- Route groups: `(auth)` for unauthenticated pages, `(protected)` for authenticated pages.
- `layout.tsx` files are **server components** by default; add `"use client"` only when interactivity is needed.
- Keep `page.tsx` files **thin** — delegate rendering logic to feature components in `components/`.
- Export a `metadata` object from server layouts/pages for SEO instead of using `<Head>`.

## Server vs Client Components

- Default to **server components**; add `"use client"` only when the component uses hooks, browser APIs, or event handlers.
- Never use React Query hooks (`useQuery`, `useMutation`) in server components — move data fetching to a client component or a dedicated feature component.
- Co-locate the `"use client"` directive at the **top of the file**, before imports.

```tsx
// ✅ correct
"use client";
import { useQuery } from "@tanstack/react-query";

// ❌ wrong — directive buried after imports
import { useQuery } from "@tanstack/react-query";
("use client");
```

## Data Fetching

- Use **React Query** (`@tanstack/react-query`) for all client-side data fetching and mutations.
- Import API functions exclusively from `@repo/api-client` — never call `fetch` or `axios` directly in components.
- Use stable, descriptive query keys that mirror the resource hierarchy:

```tsx
// ✅
useQuery({ queryKey: ["notes"], queryFn: notesApi.getNotes });
useQuery({ queryKey: ["notes", noteId], queryFn: () => notesApi.getNote(noteId) });

// ❌
useQuery({ queryKey: ["data"], queryFn: fetchData });
```

- Always handle loading and error states explicitly.
- Prefer `useMutation` with `onSuccess` invalidation over manual cache updates.

## UI Components

- Use **`@repo/ui`** for all shadcn-based primitives (Button, Card, Input, Dialog, etc.).
- Use **`@repo/ui`** for any component that should be shared across apps.
- Do **not** install shadcn components locally into `apps/web/components/ui/` — use the shared package.

```tsx
// ✅
import { Button } from "@repo/ui/components/button";
import { Card, CardContent } from "@repo/ui/components/card";

// ❌
import { Button } from "@/components/ui/button";
```

- App-specific, non-reusable components go in `apps/web/components/<feature>/`.
- Feature components are organized by domain: `components/productivity/`, `components/lifestyle/`, `components/layout/`.

## Styling

- Use **Tailwind CSS v4** utility classes for all styling — no inline `style` props unless absolutely necessary.
- Do not create separate CSS files per component; use globals only for base/reset styles in `app/globals.css`.
- Use `cn()` from `@repo/ui/lib/utils` to merge conditional class names.

```tsx
import { cn } from "@repo/ui/lib/utils";

<div className={cn("base-class", isActive && "active-class")} />;
```

## Import Aliases

| Alias                     | Resolves To                  | Use For                      |
| ------------------------- | ---------------------------- | ---------------------------- |
| `@/*`                     | `apps/web/` root             | Local app code               |
| `@repo/ui`                | `packages/ui`                | Shared UI primitives         |
| `@repo/api-client`        | `packages/api-client`        | API functions & query client |
| `@repo/typescript-config` | `packages/typescript-config` | TS configs only              |

Always prefer alias imports over relative paths.

## File & Folder Naming

- **Files**: `kebab-case.tsx` for all components and pages.
- **Components**: Named exports preferred over default exports (except `page.tsx` and `layout.tsx`, which must be default exports per Next.js).
- **Feature components**: Group by domain under `components/<domain>/<feature>/`.

## Authentication

- Auth state is managed by `better-auth` via `@/lib/auth-client`.
- Protected routes live under `app/(protected)/` — the layout handles auth guards.
- Never check auth in individual page components; rely on the `(protected)` layout.

## Notifications & Feedback

- Use **`sonner`** (`toast`) for user-facing notifications — do not use browser `alert()`.
- Show loading indicators using skeleton components from `@repo/ui/components/skeleton` rather than spinners.
