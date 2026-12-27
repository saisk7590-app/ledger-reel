# Ledger & Reel — Frontend Prototype

React + Vite + TypeScript + Tailwind prototype. No backend yet — all data
comes from `src/data/mock/*` via `src/data/queries/*` hooks, shaped exactly
like the future Flask API responses so the swap later touches one file per
module, nothing else.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:5173

## Fully working, end to end

- Sidebar navigation matching the original app's structure (Home, Tracker,
  Bills, Games, Workspaces, Settings, Master Data)
- Generic `DataTable` system (`src/components/table/`): search, sort,
  pagination (`PaginationBar` → `PaginationInfo` + `PaginationControls` +
  `ItemsPerPageDropdown`), loading/empty states, and an optional trailing
  actions column (`ActionsCell`) added automatically whenever a screen
  passes `onEdit`/`onDelete`
- **Full CRUD** on the three library screens (Tracker Library, Bills
  Services, Games Library): Add, Edit (same form, pre-filled), Delete (with
  confirmation dialog), row-click through to a Detail page — all backed by
  optimistic TanStack Query mutations against the mock cache
- **Detail pages** (Title/Service/Game) each have their own Edit and Delete,
  with Delete navigating back to the parent list
- Watchlist, Watch Log, Play Log, Bill Log, Purchase Log — all real
  `DataTable` views filtered from the same mock data, with row-click
  navigation where a detail page exists
- **Workspaces** (Movies/Games) match the original app exactly: two
  filtered side-by-side slices of existing module data, not a new data
  source — Movies = Library + OTT bills spend; Games = Backlog + hours played
- Theme system: light / dark / oled / blue / green, switchable in Settings
- Currency + date format preferences (Zustand, `src/data/store/`)
- Charts (Recharts) on every dashboard/analytics screen
- Master Data screen with option-list tables for Genres/Statuses/Platforms

## The rule this project follows

`src/data/` = pure data only (models, mock, store, queries).
`src/modules/<name>/columns/` = table headings/cell rendering, kept next to
the screens that use them. `src/components/table/` never imports anything
module-specific — it only ever receives `columns`, `data`, and optional
`onEdit`/`onDelete`/`onRowClick` callbacks as props.

## What's genuinely still a stub

- Franchise page shows real filtered data but no add/remove-from-franchise UI
- Reminders screens are read-only views of existing data (no custom
  reminder creation yet — matches a later phase of the original app)
- Master Data option lists are read-only (no add/remove value yet)
- No auth — not needed until the backend exists
