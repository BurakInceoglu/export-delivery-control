import { addDays, format, parseISO } from "date-fns";
import {
  type DemoDataset,
  type RiskImpact,
  type RiskLevel,
  type RiskScenario,
} from "@/types/domain";
import { getEffectiveProcurementStatus } from "./rules";

export const ALLOWED_DELAY_DAYS = [5, 10, 15, 30] as const;

export interface SimulationInput {
  supplierId: string;
  componentId: string;
  delayDays: number;
  scenarioName?: string;
}

function addCalendarDays(dateStr: string, days: number): string {
  return format(addDays(parseISO(dateStr), days), "yyyy-MM-dd");
}

function scoreVehicleRisk(
  impactDays: number,
  criticality: string,
  nearDeadline: boolean
): RiskLevel {
  if (impactDays >= 25 || (criticality === "Critical" && impactDays >= 15)) {
    return "Critical";
  }
  if (impactDays >= 15 || (nearDeadline && impactDays >= 10) || criticality === "Critical") {
    return "High";
  }
  if (impactDays >= 8 || criticality === "High") {
    return "Medium";
  }
  return "Low";
}

function scoreOverallRisk(
  affectedCount: number,
  batchCount: number,
  delayDays: number,
  criticality: string
): RiskLevel {
  if (affectedCount === 0) return "Low";
  if (
    (affectedCount >= 12 && delayDays >= 15) ||
    (batchCount >= 2 && delayDays >= 30) ||
    (criticality === "Critical" && affectedCount >= 10 && delayDays >= 15)
  ) {
    return "Critical";
  }
  if (affectedCount >= 6 || batchCount >= 2 || delayDays >= 15) {
    return "High";
  }
  if (affectedCount >= 2 || delayDays >= 10) {
    return "Medium";
  }
  return "Low";
}

/**
 * Deterministic What-If Risk Simulation Engine.
 *
 * Rules enforced:
 * 1. Only vehicles linked to the selected supplier+component are evaluated.
 * 2. Already Delivered vehicles are excluded from impact.
 * 3. Vehicles whose dependent work package/stage is already Completed are excluded.
 * 4. Vehicles are deduplicated via Set so no vehicle is ever double-counted.
 * 5. Simulation is pure and read-only — it never mutates project records.
 */
export function runSupplierDelaySimulation(
  dataset: DemoDataset,
  input: SimulationInput
): RiskScenario {
  const supplier = dataset.suppliers.find((s) => s.id === input.supplierId);
  const component = dataset.components.find((c) => c.id === input.componentId);

  if (!supplier || !component) {
    throw new Error("Selected supplier or component was not found in project dataset.");
  }

  const matchingProcItems = dataset.procurementItems.filter(
    (p) => p.supplierId === supplier.id && p.componentId === component.id
  );
  const procItemIds = new Set(matchingProcItems.map((p) => p.id));
  const primaryProc = matchingProcItems[0] ?? null;

  // Deduplicated vehicle tracking
  const visitedVehicleIds = new Set<string>();
  const impacts: RiskImpact[] = [];
  const affectedBatchSet = new Set<string>();
  const affectedWorkPackages = new Set<string>();
  const calculationNotes: string[] = [];

  let excludedDelivered = 0;
  let excludedCompletedStage = 0;
  let excludedAlreadyDeliveredItem = 0;

  calculationNotes.push(
    `Matched ${matchingProcItems.length} procurement item(s) for ${supplier.name} / ${component.name}.`
  );
  calculationNotes.push(
    `Evaluated dependent stage: ${component.stageDependency} (Component criticality: ${component.criticality}).`
  );

  for (const req of dataset.vehicleComponentRequirements) {
    if (req.componentId !== component.id) continue;
    if (procItemIds.size > 0 && !procItemIds.has(req.procurementItemId)) continue;
    if (visitedVehicleIds.has(req.vehicleId)) continue; // Prevent double counting

    const vehicle = dataset.vehicles.find((v) => v.id === req.vehicleId);
    if (!vehicle) continue;

    // Rule 2: Never impact already delivered vehicles
    if (vehicle.productionStatus === "Delivered") {
      excludedDelivered += 1;
      continue;
    }

    // Check if the procurement item linked to this requirement is already completely delivered
    const procItem = dataset.procurementItems.find((p) => p.id === req.procurementItemId);
    if (
      procItem &&
      getEffectiveProcurementStatus(procItem, dataset.referenceDate) === "Delivered"
    ) {
      excludedAlreadyDeliveredItem += 1;
      continue;
    }

    // Rule 3: Re-evaluate if dependent stage is already Completed
    const dependentMilestone = dataset.productionMilestones.find(
      (m) => m.vehicleId === vehicle.id && m.stage === component.stageDependency
    );
    if (dependentMilestone && dependentMilestone.status === "Completed") {
      excludedCompletedStage += 1;
      continue;
    }

    visitedVehicleIds.add(vehicle.id);

    const originalPlannedDate =
      dependentMilestone?.plannedDate ?? vehicle.plannedCompletionDate;
    const projectedDate = addCalendarDays(originalPlannedDate, input.delayDays);

    const batch = dataset.deliveryBatches.find((b) =>
      b.vehicleIds.includes(vehicle.id)
    );
    if (batch) {
      affectedBatchSet.add(batch.id);
    }

    // Work package = Stage + Configuration
    affectedWorkPackages.add(`${component.stageDependency} (${vehicle.configurationType})`);

    const openQualityChecksForVehicle = dataset.qualityChecks.filter(
      (q) =>
        q.vehicleId === vehicle.id &&
        q.isRequired &&
        q.status !== "Passed"
    ).length;

    const nearDeadline = batch
      ? addCalendarDays(vehicle.plannedCompletionDate, input.delayDays) >
        batch.plannedDeliveryDate
      : false;

    const riskLevel = scoreVehicleRisk(
      input.delayDays,
      component.criticality,
      nearDeadline
    );

    const explanation = batch
      ? `${component.stageDependency} slips from ${originalPlannedDate} to ${projectedDate} (+${input.delayDays}d).${
          nearDeadline
            ? ` Threatens ${batch.name} target (${batch.plannedDeliveryDate}).`
            : ` Buffer remains before ${batch.name} (${batch.plannedDeliveryDate}).`
        }`
      : `${component.stageDependency} slips by +${input.delayDays} days (${originalPlannedDate} → ${projectedDate}).`;

    impacts.push({
      vehicleId: vehicle.id,
      configurationType: vehicle.configurationType,
      currentStatus: vehicle.productionStatus,
      affectedStage: component.stageDependency,
      originalPlannedDate,
      projectedDate,
      impactDays: input.delayDays,
      riskLevel,
      affectedBatchId: batch?.id ?? null,
      affectedQualityChecks: openQualityChecksForVehicle,
      explanation,
    });
  }

  impacts.sort((a, b) => a.vehicleId.localeCompare(b.vehicleId));

  if (excludedDelivered > 0) {
    calculationNotes.push(`Excluded ${excludedDelivered} already delivered vehicle(s).`);
  }
  if (excludedAlreadyDeliveredItem > 0) {
    calculationNotes.push(
      `Excluded ${excludedAlreadyDeliveredItem} vehicle link(s) whose procurement batch is already Delivered.`
    );
  }
  if (excludedCompletedStage > 0) {
    calculationNotes.push(
      `Excluded ${excludedCompletedStage} vehicle(s) where ${component.stageDependency} stage is already Completed.`
    );
  }
  calculationNotes.push(
    `Deduplication guard active: ${impacts.length} unique vehicle(s) impacted across ${affectedBatchSet.size} delivery batch(es).`
  );

  const overallRiskLevel = scoreOverallRisk(
    impacts.length,
    affectedBatchSet.size,
    input.delayDays,
    component.criticality
  );

  const recommendedActions: string[] = [];
  if (impacts.length === 0) {
    recommendedActions.push(
      "No active vehicles are exposed to this supplier delay based on current completions and allocations."
    );
  } else {
    recommendedActions.push("Request formal supplier recovery schedule and root-cause report.");
    if (input.delayDays >= 15 || component.criticality === "Critical") {
      recommendedActions.push(
        "Activate alternative supplier / split-order contingency review."
      );
    }
    recommendedActions.push(
      `Re-sequence ${component.stageDependency} work packages to prioritize nearest delivery batch.`
    );
    if (affectedBatchSet.size > 0) {
      recommendedActions.push(
        `Assess partial-delivery or batch rebalancing across ${affectedBatchSet.size} affected batch(es).`
      );
    }
    if (impacts.some((i) => i.affectedQualityChecks > 0)) {
      recommendedActions.push(
        "Reserve Quality Engineering inspection slots ahead of revised component arrival."
      );
    }
  }

  const timestamp = new Date().toISOString();
  return {
    id: `SCN-${Date.now().toString(36).toUpperCase()}`,
    projectId: dataset.project.id,
    name:
      input.scenarioName?.trim() ||
      `${supplier.name} — ${component.name} (+${input.delayDays}d Delay)`,
    description: `Simulated ${input.delayDays}-day delivery slip on ${component.name} supplied by ${supplier.name}.`,
    supplierId: supplier.id,
    componentId: component.id,
    procurementItemId: primaryProc?.id ?? null,
    delayDays: input.delayDays,
    overallRiskLevel,
    affectedVehicleCount: impacts.length,
    affectedBatchCount: affectedBatchSet.size,
    affectedWorkPackageCount: affectedWorkPackages.size,
    affectedBatchIds: Array.from(affectedBatchSet).sort(),
    affectedWorkPackages: Array.from(affectedWorkPackages).sort(),
    impacts,
    recommendedActions,
    calculationNotes,
    createdBy: "Demo Operator",
    createdAt: timestamp,
  };
}
