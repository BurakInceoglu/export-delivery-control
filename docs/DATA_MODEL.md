# Data Model Reference

The relational PostgreSQL schema is defined in [`supabase/migrations/0001_initial_schema.sql`](../supabase/migrations/0001_initial_schema.sql).

## Core Tables (16)
1. `departments` — Organizational units responsible for stages and checks.
2. `users` — Role-aware user records (`is_demo_user` separates demo accounts).
3. `projects` — Separates public reference fields (`contract_value_usd`, `total_vehicles`, `count_4x4`, `count_6x4`, `delivery_duration_days`, `planned_delivery_year`) from simulated schedule fields.
4. `vehicle_configurations` — `4x4` (33) and `6x4` (11).
5. `suppliers` — Fictional demo suppliers (`Alpha`–`Epsilon`).
6. `components` — Component catalog with criticality, `stage_dependency`, lead time, and `NUMERIC(14,2)` unit cost.
7. `vehicles` — 44 individually tracked records (`PNP-001`..`PNP-044`).
8. `procurement_items` — Purchase orders linking `supplier_id` + `component_id` + quantities + planned/actual dates.
9. `vehicle_component_requirements` — Many-to-many join linking each vehicle to mandatory procurement items.
10. `production_milestones` — 6 ordered stages per vehicle (264 rows).
11. `quality_checks` — 7 categories per vehicle (308 rows), required vs optional.
12. `delivery_batches` — Export handover batches (`BAT-01`..`BAT-04`).
13. `delivery_batch_vehicles` — Unique vehicle-to-batch assignment.
14. `risk_scenarios` — Saved What-If simulation snapshots.
15. `risk_impacts` — Vehicle-level projected impact rows per scenario.
16. `activity_logs` — Immutable operational audit trail.

## Integrity Rules
- Monetary values use `NUMERIC(14, 2)` (never floating point).
- Controlled statuses enforced via PostgreSQL `ENUM`s.
- Unique constraints prevent duplicate milestones (`vehicle_id, stage`), duplicate quality checks (`vehicle_id, check_category`), and duplicate vehicle batch assignments (`vehicle_id`).
- Row-Level Security (RLS) is enabled across operational tables with baseline authenticated read policies.
