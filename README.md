# EXPORT DELIVERY CONTROL
**Order-to-Delivery Assurance Platform — Enterprise B2B PoC (v1.0.0)**

**Live Demo:** https://export-delivery-control.vercel.app/  
**Executive Brief (PDF):** [docs/EXPORT_DELIVERY_CONTROL_Executive_Brief.pdf](docs/EXPORT_DELIVERY_CONTROL_Executive_Brief.pdf)

> **DEMO DATA — PUBLIC REFERENCE & SIMULATED OPERATIONS**  
> This is an independent functional Proof of Concept (PoC) inspired by publicly disclosed export project parameters. It is **not** developed, endorsed, or used by Katmerciler. All suppliers, prices, dates, production statuses, quality records, and risk simulations are synthetic demo data.

## Overview
Export Delivery Control provides end-to-end operational visibility from export order configuration through vehicle production, supplier readiness, quality acceptance, delivery batch staging, and deterministic What-If supplier delay simulation.

### Core Modules
1. **Project Overview (`/`)** — Dynamic KPIs, production stage progress, 4x4 / 6x4 split, critical procurement watchlist, delivery milestones, open actions, and activity log.
2. **Vehicle Configuration Tracking (`/vehicles` & `/vehicles/[id]`)** — Manage 44 export vehicles (`PNP-001`..`PNP-044`: 33 × 4x4, 11 × 6x4) with search, filters, sorting, pagination, CSV export, stage timelines, and Delivery Readiness Gate validation.
3. **Supplier Readiness (`/procurement`)** — Fictional demo suppliers (`Alpha`–`Epsilon`), component catalog, CRUD for procurement items, and automatic overdue detection relative to the reference date.
4. **Quality & Acceptance (`/quality`)** — Required & optional inspection checklists per vehicle. Enforces mandatory pass gate before `Ready for Delivery` and requires failure/corrective notes.
5. **Delivery Management (`/delivery`)** — Create delivery batches, assign/reassign vehicles, and track batch readiness against the central Delivery Readiness Gate.
6. **What-If Risk Simulator (`/simulator`)** — Deterministic supplier delay engine (`5 / 10 / 15 / 30 Days`) with deduplicated vehicle impact, batch exposure, calculation trace, recommended actions, CSV export, and scenario history.
7. **Settings & Governance (`/settings`)** — Runtime mode visibility, role preview switcher, public reference vs simulated data classification, and demo dataset reset.

## Tech Stack
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Charts & Icons:** Recharts, Lucide React
- **Validation & Dates:** Zod, date-fns
- **Database Schema:** PostgreSQL / Supabase (`supabase/migrations/0001_initial_schema.sql`)
- **Demo Persistence:** Repository-abstracted `localStorage` store (zero external DB credentials required to run)

## Getting Started
```bash
npm install
npm run dev
```
Open http://localhost:3000. The application automatically seeds all 44 vehicles and related records in Demo Mode.

### Scripts
- `npm run dev` — Start local development server
- `npm run typecheck` — Run TypeScript type check (`tsc --noEmit`)
- `npm test` — Run automated domain & risk simulation tests (`tsx --test tests/*.test.ts`)
- `npm run build` — Production build

### Optional Supabase Configuration
Copy `.env.example` to `.env.local` and supply:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Apply `supabase/migrations/0001_initial_schema.sql` to your PostgreSQL/Supabase instance.

## Documentation
- [Product Requirements Document (PRD)](docs/PRD.md)
- [Architecture Overview](docs/ARCHITECTURE.md)
- [Data Model Reference](docs/DATA_MODEL.md)
- [Risk Simulation Business Logic](docs/RISK_SIMULATION.md)

## Known Limitations (PoC v1.0)
- **Authentication:** Demo role switcher is provided for preview; production SSO/RBAC and server-side Supabase Auth sessions are not yet wired.
- **Persistence:** Runs on client-side `localStorage` in Demo Mode by default; full live SupabaseRepository CRUD binding is planned for v1.1 after provisioning a live Supabase project.
- **Localization:** UI is English-only with dictionary structure in `src/lib/i18n.ts` prepared for future Turkish (`tr`) support.
- **Reporting:** CSV export is active across major registers; PDF executive report generation and ERP webhooks are deferred to Roadmap Phase 2/3.
