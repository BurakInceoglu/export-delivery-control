# Architecture Documentation

## High-Level Design
```text
src/
├── app/                      # Next.js App Router pages (6 core modules + settings)
├── components/
│   ├── layout/app-shell.tsx  # Persistent sidebar, header, demo bar, toasts
│   ├── providers/app-store.tsx # Client state + persisted mutations + audit log
│   └── ui/primitives.tsx     # Enterprise UI primitives (Badge, Card, Modal, Button)
├── lib/
│   ├── domain/
│   │   ├── rules.ts          # Delivery Readiness Gate, Overdue & KPI calculators
│   │   └── risk-simulator.ts # Deterministic What-If supplier delay engine
│   ├── data/
│   │   ├── seed.ts           # Deterministic 44-vehicle seed generator
│   │   └── repository.ts     # Persistence abstraction (DemoRepository / Supabase-ready)
│   ├── supabase/client.ts    # Safe env-gated Supabase client factory
│   ├── i18n.ts               # Localization dictionary (EN active, TR-ready)
│   └── utils.ts              # Formatting (USD, Europe/Istanbul) & CSV export
└── types/domain.ts           # Strongly typed entities aligned with SQL schema
```

## Key Architectural Decisions
1. **Repository Abstraction:** Domain rules and UI components never access `localStorage` or Supabase directly. All persistence flows through `ProjectRepository`.
2. **Centralized Business Logic:** Gate checks (`evaluateDeliveryReadiness`, `validateVehicleStatusTransition`) and overdue status (`getEffectiveProcurementStatus`) live in `src/lib/domain/rules.ts` so they can be shared across frontend, future server routes, and automated tests.
3. **Pure Simulation Engine:** `runSupplierDelaySimulation` is a pure function with zero side effects — guaranteeing live project records cannot be mutated accidentally by What-If runs.
4. **Public Reference Separation:** Contract-level public reference values sit in dedicated fields on `projects`, visually and structurally separated from simulated operational tables.
