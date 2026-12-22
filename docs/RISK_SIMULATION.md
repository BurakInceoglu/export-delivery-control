# Risk Simulation Business Logic

The deterministic What-If Risk Simulation Engine lives in [`src/lib/domain/risk-simulator.ts`](../src/lib/domain/risk-simulator.ts).

## Inputs
- `supplierId`: Selected supplier (e.g., `SUP-BETA`).
- `componentId`: Component supplied by that supplier (e.g., `CMP-CCTV-01`).
- `delayDays`: Horizon selected from `{5, 10, 15, 30}` calendar days.

## Deterministic Evaluation Rules
1. **Strict Linking:** Only procurement items matching the exact `(supplierId, componentId)` pair and vehicles linked through `vehicle_component_requirements` are evaluated.
2. **Exclude Delivered Vehicles:** Any vehicle with `productionStatus === "Delivered"` is skipped and logged in the calculation trace.
3. **Exclude Delivered Procurement Lots:** If the linked procurement item is already completely delivered, vehicles assigned to that lot are unaffected.
4. **Exclude Completed Stages:** If the vehicle's milestone matching `component.stageDependency` is already `Completed`, that vehicle is excluded.
5. **Deduplication Guard:** A `Set<string>` tracks visited `vehicleId` values so no vehicle can ever be counted twice.
6. **Date Projection:** Shifts the dependent milestone's `plannedDate` by `+delayDays` and compares the vehicle's projected finish against its delivery batch target date.
7. **Risk Scoring:** Combines `impactDays`, component `criticality`, affected vehicle count, and batch target proximity into `Low | Medium | High | Critical`.
8. **Zero Side Effects:** Never mutates live project tables; saving writes an isolated snapshot into `risk_scenarios`.
