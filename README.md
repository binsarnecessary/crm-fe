# Nova CRM — Frontend

A glassmorphism CRM dashboard built with **Next.js 15 (App Router)**, **TypeScript**, and **Tailwind CSS v3**.

## Stack

| Concern        | Library                          |
| -------------- | -------------------------------- |
| Framework      | Next.js 15 (App Router)          |
| Language       | TypeScript                       |
| Styling        | Tailwind CSS v3 + CSS variables  |
| Data fetching  | @tanstack/react-query + axios    |
| Tables         | @tanstack/react-table (server)   |
| Charts         | recharts                         |
| Icons          | lucide-react                     |
| Forms          | react-hook-form + zod            |
| Auth state     | React context + localStorage     |

## Getting started

```bash
npm install
cp .env.local.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:4000/api
npm run dev                        # http://localhost:3000
```

The app expects the CRM backend to be running at **http://localhost:4000** (API base `…/api`).
Endpoints and response envelopes follow `docs/API_CONTRACT.md`.

### Demo login

```
Email:    admin@crm.test
Password: password123
```

(The login form is pre-filled with these credentials.)

## Features

- **Auth** — login / register with zod validation, bearer-token storage, silent
  refresh on `401` (single in-flight refresh + retry), route guard that redirects
  unauthenticated users to `/login`.
- **RBAC** — `hasPermission()` from `AuthContext` (with `domain:*` wildcard support)
  drives nav visibility and page guards (`Roles & Permission`, `Audit Log`).
- **Dashboard** — 4 KPI cards with sparklines, revenue vs. target area chart
  (range switch), win/loss donut, pipeline bar chart, recent-activity feed —
  each with loading skeletons and empty states.
- **Contacts** — server-side `@tanstack/react-table`: avatar + stage pill +
  role badge columns, filter chips (All / Won / Open / Lost), debounced search,
  column sorting, xlsx/pdf export, and paginated footer — all wired to
  `/contacts` query params.
- **Theming** — purple→blue radial gradient background, frosted `.glass` surfaces,
  optional dark variant via `[data-theme="dark"]`, `prefers-reduced-motion`
  respected, visible focus rings, system-ui font (no external CDN).

## Structure

```
src/
├── app/
│   ├── (auth)/            login, register
│   ├── (dashboard)/       guarded shell + dashboard, contacts, deals,
│   │                      reports, roles, audit, settings
│   ├── layout.tsx         root: providers + metadata ("Nova CRM")
│   ├── providers.tsx      QueryClient + Auth + Theme + Toast
│   └── globals.css        glass tokens as CSS variables + utilities
├── components/            GlassCard, Sidebar, Topbar, KpiCard, DataTable,
│                          Pill, RoleBadge, Charts/*, ui/*
├── context/               AuthContext, ThemeContext, ToastContext
├── hooks/                 useAuth, useDebounce
├── lib/                   api (axios), queryClient, services, tokens, format, cn
└── types/                 API contract types
```

## Notes

- No external font CDN — CSP-safe `system-ui` stack per the design tokens.
- Colors, radii, shadows, and the gradient background are encoded as CSS
  variables in `globals.css` and surfaced to Tailwind in `tailwind.config.ts`.
