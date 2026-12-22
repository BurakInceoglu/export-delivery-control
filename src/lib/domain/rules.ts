import {
  type DeliveryReadinessEvaluation,
  type DemoDataset,
  type ProcurementItem,
  type ProcurementStatus,
  type ProjectKPIs,
  type QualityCheck,
  type RiskLevel,
  type StageName,
  type Vehicle,
  type VehicleStatus,
} from "@/types/domain";

const MANDATORY_PRODUCTION_STAGES: StageName[] = [
  "Engineering",
  "Procurement",
  "Production",
  "Integration",
  "Quality",
];

/**
 * Determines whether a procurement item is overdue compared to the reference date.
 * Automatically flags items past their planned delivery date that are not yet delivered.
 */
export function isProcurementOverdue(
  item: ProcurementItem,
  referenceDate: string
): boolean {
  if (
    item.procurementStatus === "Delivered" ||
    item.deliveredQuantity >= item.orderedQuantity
  ) {
    return false;
  }
  return item.plannedDeliveryDate < referenceDate;
}

/**
 * Resolves the effective procurement status, automatically marking past-due incomplete
 * items as "Delayed" unless explicitly "Blocked".
 */
export function getEffectiveProcurementStatus(
  item: ProcurementItem,
  referenceDate: string
): ProcurementStatus {
  if (item.deliveredQuantity >= item.orderedQuantity) return "Delivered";
  if (item.procurementStatus === "Blocked") return "Blocked";
  if (isProcurementOverdue(item, referenceDate)) return "Delayed";
  if (item.deliveredQuantity > 0 && item.deliveredQuantity < item.orderedQuantity) {
    return "Partially Delivered";
  }
  return item.procurementStatus;
}

/**
 * Computes how many calendar days a procurement item is overdue (0 if on time / delivered).
 */
export function getDaysOverdue(
  plannedDate: string,
  referenceDate: string,
  actualDate?: string | null
): number {
  const compareTo = actualDate ? new Date(actualDate) : new Date(referenceDate);
  const planned = new Date(plannedDate);
  const diffMs = compareTo.getTime() - planned.getTime();
  return diffMs > 0 ? Math.ceil(diffMs / (1000 * 60 * 60 * 24)) : 0;
}

/**
 * Derives aggregate quality status for a vehicle from its quality checks.
 */
export function deriveVehicleQualityStatus(checks: QualityCheck[]) {
  if (checks.length === 0) return "Not Started" as const;
  if (checks.some((c) => c.status === "Failed")) return "Failed" as const;
  if (checks.some((c) => c.status === "Requires Review")) return "Requires Review" as const;
  const required = checks.filter((c) => c.isRequired);
  if (required.length > 0 && required.every((c) => c.status === "Passed")) {
    return "Passed" as const;
  }
  if (checks.some((c) => c.status === "In Progress" || c.status === "Passed")) {
    return "In Progress" as const;
  }
  return "Not Started" as const;
}

/**
 * Central Delivery Readiness Gate (Single Source of Truth).
 * A vehicle may be Ready for Delivery ONLY when:
 *  1. All mandatory production stages (Engineering -> Quality) are Completed.
 *  2. All mandatory components linked to the vehicle are Delivered.
 *  3. All required quality checks are Passed.
 *  4. Delivery documents are complete and no critical blocker is open.
 */
export function evaluateDeliveryReadiness(
  dataset: DemoDataset,
  vehicleId: string
): DeliveryReadinessEvaluation {
  const vehicle = dataset.vehicles.find((v) => v.id === vehicleId);
  if (!vehicle) {
    return {
      vehicleId,
      isEligible: false,
      readinessPct: 0,
      missingProductionStages: [...MANDATORY_PRODUCTION_STAGES],
      missingMandatoryComponents: [],
      incompleteQualityChecks: [],
      failedQualityChecks: [],
      missingDocuments: true,
      hasCriticalBlocker: true,
      reasons: ["Vehicle record not found."],
    };
  }

  const milestones = dataset.productionMilestones.filter((m) => m.vehicleId === vehicleId);
  const missingProductionStages = MANDATORY_PRODUCTION_STAGES.filter((stage) => {
    const ms = milestones.find((m) => m.stage === stage);
    return !ms || ms.status !== "Completed";
  });

  const requirements = dataset.vehicleComponentRequirements.filter(
    (r) => r.vehicleId === vehicleId && r.isMandatory
  );
  const missingMandatoryComponents: string[] = [];
  for (const req of requirements) {
    const proc = dataset.procurementItems.find((p) => p.id === req.procurementItemId);
    const comp = dataset.components.find((c) => c.id === req.componentId);
    const effStatus = proc
      ? getEffectiveProcurementStatus(proc, dataset.referenceDate)
      : "Planned";
    if (!proc || effStatus !== "Delivered") {
      missingMandatoryComponents.push(comp ? comp.name : req.componentId);
    }
  }

  const qChecks = dataset.qualityChecks.filter((q) => q.vehicleId === vehicleId && q.isRequired);
  const failedQualityChecks = qChecks
    .filter((q) => q.status === "Failed")
    .map((q) => q.checkCategory);
  const incompleteQualityChecks = qChecks
    .filter((q) => q.status !== "Passed" && q.status !== "Failed")
    .map((q) => q.checkCategory);

  const missingDocuments = !vehicle.documentsComplete;
  const hasCriticalBlocker =
    vehicle.hasCriticalBlocker || vehicle.productionStatus === "Blocked";

  const reasons: string[] = [];
  if (missingProductionStages.length > 0) {
    reasons.push(`Incomplete stages: ${missingProductionStages.join(", ")}`);
  }
  if (missingMandatoryComponents.length > 0) {
    reasons.push(
      `${missingMandatoryComponents.length} mandatory component(s) pending delivery`
    );
  }
  if (failedQualityChecks.length > 0) {
    reasons.push(`Failed quality check(s): ${failedQualityChecks.join(", ")}`);
  }
  if (incompleteQualityChecks.length > 0) {
    reasons.push(
      `${incompleteQualityChecks.length} required quality check(s) not passed`
    );
  }
  if (missingDocuments) {
    reasons.push("Delivery documentation package incomplete");
  }
  if (hasCriticalBlocker) {
    reasons.push("Open critical blocker on vehicle");
  }

  const totalChecks =
    MANDATORY_PRODUCTION_STAGES.length +
    Math.max(requirements.length, 1) +
    Math.max(qChecks.length, 1) +
    2; // docs + blocker
  const passedChecks =
    (MANDATORY_PRODUCTION_STAGES.length - missingProductionStages.length) +
    Math.max(requirements.length - missingMandatoryComponents.length, 0) +
    Math.max(qChecks.length - failedQualityChecks.length - incompleteQualityChecks.length, 0) +
    (missingDocuments ? 0 : 1) +
    (hasCriticalBlocker ? 0 : 1);

  const isEligible =
    missingProductionStages.length === 0 &&
    missingMandatoryComponents.length === 0 &&
    failedQualityChecks.length === 0 &&
    incompleteQualityChecks.length === 0 &&
    !missingDocuments &&
    !hasCriticalBlocker;

  const readinessPct =
    vehicle.productionStatus === "Delivered"
      ? 100
      : Math.min(99, Math.round((passedChecks / totalChecks) * 100));

  return {
    vehicleId,
    isEligible: isEligible || vehicle.productionStatus === "Delivered",
    readinessPct: isEligible ? 100 : readinessPct,
    missingProductionStages,
    missingMandatoryComponents,
    incompleteQualityChecks,
    failedQualityChecks,
    missingDocuments,
    hasCriticalBlocker,
    reasons,
  };
}

/**
 * Validates whether a requested vehicle status transition satisfies business gates.
 */
export function validateVehicleStatusTransition(
  dataset: DemoDataset,
  vehicle: Vehicle,
  nextStatus: VehicleStatus
): { allowed: boolean; message?: string } {
  if (nextStatus === "Ready for Delivery" || nextStatus === "Delivered") {
    const evalResult = evaluateDeliveryReadiness(dataset, vehicle.id);
    if (!evalResult.isEligible) {
      return {
        allowed: false,
        message: `Cannot move ${vehicle.id} to "${nextStatus}": ${evalResult.reasons.join(" · ")}`,
      };
    }
  }
  return { allowed: true };
}

/**
 * Computes all Project Overview KPIs dynamically from actual records.
 */
export function calculateProjectKPIs(dataset: DemoDataset): ProjectKPIs {
  const { vehicles, procurementItems, qualityChecks, referenceDate } = dataset;
  const totalVehicles = vehicles.length;
  const count4x4 = vehicles.filter((v) => v.configurationType === "4x4").length;
  const count6x4 = vehicles.filter((v) => v.configurationType === "6x4").length;

  const vehiclesInProduction = vehicles.filter((v) =>
    ["Engineering", "Procurement", "Production", "Integration", "Quality Control"].includes(
      v.productionStatus
    )
  ).length;
  const vehiclesDelivered = vehicles.filter((v) => v.productionStatus === "Delivered").length;
  const vehiclesReadyForDelivery = vehicles.filter(
    (v) => v.productionStatus === "Ready for Delivery"
  ).length;
  const vehiclesCompleted = vehiclesDelivered + vehiclesReadyForDelivery;
  const blockedVehicles = vehicles.filter((v) => v.productionStatus === "Blocked").length;

  const delayedVehicles = vehicles.filter((v) => {
    if (v.productionStatus === "Delivered") return false;
    if (v.productionStatus === "Blocked") return true;
    const hasDelayedMs = dataset.productionMilestones.some(
      (m) => m.vehicleId === v.id && (m.status === "Delayed" || m.status === "Blocked")
    );
    return (
      hasDelayedMs ||
      (v.plannedCompletionDate < referenceDate && v.productionStatus !== "Ready for Delivery")
    );
  }).length;

  const criticalProcurementItems = procurementItems.filter(
    (p) =>
      (p.criticality === "Critical" || p.criticality === "High") &&
      getEffectiveProcurementStatus(p, referenceDate) !== "Delivered"
  ).length;

  const delayedProcurementItems = procurementItems.filter((p) => {
    const eff = getEffectiveProcurementStatus(p, referenceDate);
    return eff === "Delayed" || eff === "Blocked";
  }).length;

  const openQualityIssues = qualityChecks.filter(
    (q) => q.status === "Failed" || q.status === "Requires Review"
  ).length;

  const overallProjectProgress =
    totalVehicles > 0
      ? Math.round(
          (vehicles.reduce((sum, v) => sum + v.productionProgress, 0) / totalVehicles) * 10
        ) / 10
      : 0;

  let overallRiskLevel: RiskLevel = "Low";
  const delayRatio = totalVehicles > 0 ? delayedVehicles / totalVehicles : 0;
  if (blockedVehicles >= 2 || delayRatio >= 0.25 || delayedProcurementItems >= 4) {
    overallRiskLevel = "Critical";
  } else if (delayedVehicles >= 5 || delayedProcurementItems >= 2 || openQualityIssues >= 6) {
    overallRiskLevel = "High";
  } else if (delayedVehicles >= 2 || openQualityIssues >= 2 || delayedProcurementItems >= 1) {
    overallRiskLevel = "Medium";
  }

  return {
    totalVehicles,
    vehiclesInProduction,
    vehiclesCompleted,
    vehiclesReadyForDelivery,
    vehiclesDelivered,
    delayedVehicles,
    blockedVehicles,
    criticalProcurementItems,
    delayedProcurementItems,
    openQualityIssues,
    overallProjectProgress,
    overallRiskLevel,
    count4x4,
    count6x4,
  };
}
