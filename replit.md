# SnapQuest Pro

## Project Overview

**SnapQuest Pro** — a full-featured French-language photo-sharing social network. Advanced version of SnapQuest (snapquest-dark.up.railway.app). Dark space theme, violet/pink gradient, built entirely in French.

## Architecture

pnpm workspace monorepo:
- `artifacts/snapquest-pro` — React + Vite frontend (port auto-assigned, preview path `/`)
- `artifacts/api-server` — Express 5 backend (port 8080, path `/api`)
- `lib/api-spec` — OpenAPI spec + Orval codegen
- `lib/api-client-react` — Generated React Query hooks
- `lib/api-zod` — Generated Zod schemas
- `lib/db` — Drizzle ORM schema + PostgreSQL client

## Stack

- **Frontend**: React + Vite + Tailwind CSS v4 + Framer Motion + Wouter routing
- **Backend**: Express 5 + express-session + bcryptjs
- **Database**: PostgreSQL + Drizzle ORM (tables: users, posts, likes, saved_posts, comments, follows, stories, story_views, notifications, conversations, messages)
- **API codegen**: Orval from OpenAPI 3.0 spec
- **Auth**: Session-based (express-session + bcryptjs), SESSION_SECRET env var

## Features

- Auth: register, login, logout, /auth/me
- Feed: paginated posts from followed users
- Stories: 24h expiry, grouped by user, view tracking
- Posts: CRUD, like (toggle), save (toggle), double-tap like
- Comments: per post, with notifications
- Profiles: follow/unfollow, posts grid, bio, stats
- Explore: trending grid, user search, post search, suggested users
- Notifications: like/comment/follow/mention, mark read
- Messages: conversations, real-time-style chat
- Settings: profile update (avatar, bio, website)

## Theme

Always dark — deep space navy (`#0a0a14`), violet primary (`hsl(265 75% 62%)`), pink accent (`hsl(320 70% 60%)`). Space Grotesk + Inter fonts. Gradient logo and text.

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Demo Accounts

- `testuser` / `password123` — Test User
- `marie_photo` / `password123` — Marie Dupont (photographe, Paris)

## Important Notes

- `lib/api-zod/src/index.ts` must export ONLY `export * from "./generated/api"` (not types) to avoid TS2308 duplicate errors
- `db.execute()` in Drizzle returns `{ rows: [] }` — use `(result as any).rows ?? Array.from(result as any)`
- Always dark — never use `@apply dark` in CSS with Tailwind v4; add `class="dark"` to HTML or use `:root` vars
