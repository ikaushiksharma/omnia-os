# Omnia OS

A personal dashboard that brings tasks, projects, notes, calendar, focus sessions, habits, a
watchlist and Gmail into one workspace, with a Gemini-powered assistant on top.

[FEATURES.md](FEATURES.md) explains every feature and how it is built.

## Stack

| Layer    | Technology                                                                  |
| -------- | --------------------------------------------------------------------------- |
| Monorepo | Turborepo and Bun workspaces                                                |
| API      | NestJS 11, Prisma 7, PostgreSQL, Better Auth                                |
| Web      | Next.js 16 (App Router), React 19, Tailwind CSS 4, TanStack Query, Lexical  |
| Services | Gemini, Gmail, Google Calendar, TMDB, Resend, Web Push                      |

```
apps/api              REST API, http://localhost:3000
apps/web              web app, http://localhost:8000
packages/api-client   typed calls to the API
packages/core         habit, date and note logic shared by both apps
packages/ui           shared components and theme
```

## Run it locally

You need [Bun](https://bun.sh), Node.js 22 or newer, and Docker (or your own PostgreSQL).

```sh
docker compose up -d
docker exec postgres createdb -U postgres omniaos

cp apps/api/.env.example apps/api/.env   # then fill it in
cp apps/web/.env.example apps/web/.env
bun install

(cd packages/core && bun run build)
(cd apps/api && bunx prisma migrate deploy)
bun run dev
```

Open http://localhost:8000. New accounts are created by signing in with Google or GitHub, so at
least one of the two needs its client id and secret. Gmail and Calendar need Google.

## Checks

```sh
bun run test
bun run lint
bun run check-types
bun run build
```

## Releases

Omnia OS uses one version for the web app and API. For a release, add one new
`releases/vMAJOR.MINOR.PATCH.md` file in the pull request with user-facing changes,
migration steps and compatibility notes. Use a patch for fixes, a minor for features
and a major for breaking changes after 1.0. Before 1.0, call out breaking changes
in the next minor release. Skip the file for routine merges.

After checks pass and the change lands on `main`, the **Publish release** workflow
uses the new file to publish a [GitHub release](https://github.com/ikaushiksharma/omnia-os/releases)
and matching Git tag at that commit. Editing existing notes does not republish them.
If publishing fails, check the Actions log and rerun the failed job. Never move a published tag.
