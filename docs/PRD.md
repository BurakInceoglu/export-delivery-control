# Product Requirements Document (PRD)
**Product:** EXPORT DELIVERY CONTROL — Order-to-Delivery Assurance Platform  
**Version:** 1.0 (MVP PoC)

## 1. Product Vision
Provide defense & special-purpose vehicle export teams with a single operational control tower that connects vehicle build progress, supplier readiness, quality acceptance, and delivery batches — turning supplier delays into early, quantifiable vehicle-level decisions.

## 2. Problem Statement
In multi-configuration export vehicle programs, information is frequently siloed across spreadsheets, procurement trackers, and inspection logs. Late visibility into a single delayed component can stall multiple vehicles, trigger missed shipment batches, and delay contractual milestones.

## 3. Target Users
- **Project Manager:** Overall progress, milestones, risk posture, open actions.
- **Production Planner:** Vehicle stage timelines, production status, blockers.
- **Procurement Specialist:** Supplier reliability, component POs, overdue flags.
- **Quality Engineer:** Pre-delivery inspections, failure reasons, acceptance gates.
- **Logistics Specialist:** Delivery batches, handover readiness, documentation.
- **Executive:** High-level KPIs, fleet mix, delivery risk exposure.

## 4. Business Requirements
1. Clearly separate publicly disclosed reference parameters from simulated operational data.
2. Calculate all KPIs dynamically from underlying vehicle, procurement, and quality records.
3. Enforce a centralized **Delivery Readiness Gate** so incomplete/failed vehicles cannot become `Ready for Delivery`.
4. Automatically flag past-due incomplete procurement items as `Delayed`.
5. Quantify supplier delay impact deterministically without double-counting or mutating live records.

## 5. Functional Requirements
- **FR-01:** Dashboard with 8 live clickable KPI cards, stage chart, status distribution, 4x4/6x4 split, critical watchlist, batches, actions, and activity log.
- **FR-02:** 44 individually tracked vehicles (`PNP-001`..`PNP-044`) with filtering, sorting, pagination, CSV export, stage timeline, status updates with confirmation modal, and documentation toggle.
- **FR-03:** Procurement CRUD with automatic overdue calculation and supplier filtering.
- **FR-04:** Quality check updates requiring failure reasons and corrective action notes on failed checks.
- **FR-05:** Delivery batch creation, vehicle reassignment, and live gate evaluation per vehicle.
- **FR-06:** What-If Risk Simulator (`5, 10, 15, 30 Days`) with impact table, calculation trace, recommended actions, CSV export, and scenario history.

## 6. Non-Functional Requirements
- Responsive desktop-first enterprise UI (`#14243A` navy, information-dense tables).
- Zero hardcoded secrets; `.env.example` provided.
- Deterministic, unit-testable domain rules decoupled from React components.
- Consistent `Europe/Istanbul` timestamp display and USD currency formatting.

## 7. User Stories & Acceptance Criteria
- *As a Project Manager*, I want to click "Delayed Vehicles" on the dashboard and inspect those exact vehicles. **AC:** Navigates to `/vehicles?risk=High` showing filtered records matching KPI count logic.
- *As a Quality Engineer*, I want the system to block a vehicle with a failed Functional Test from moving to `Ready for Delivery`. **AC:** `validateVehicleStatusTransition` returns `{ allowed: false }` and displays the blocking reason.
- *As a Procurement Specialist*, I want to simulate a 15-day slip on Supplier Beta's CCTV kit and see which vehicles and batches are exposed. **AC:** Simulator returns unique non-delivered impacted vehicles, affected batches, explanation trace, and leaves live dataset unmodified.

## 8. MVP Scope
Included: Overview, Vehicles, Procurement, Quality & Acceptance, Delivery Management, Risk Simulator, Settings, SQL schema, Demo Mode, CSV export, automated domain tests.

## 9. Future Roadmap
- **Phase 2:** Live Supabase Auth + RLS write policies, CSV import, Turkish (`tr`) localization, PDF executive report.
- **Phase 3:** ERP/MES API connectors, predictive lead-time variance analytics, after-sales service & warranty tracking.
