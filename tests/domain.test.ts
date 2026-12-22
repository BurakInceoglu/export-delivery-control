import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildDemoDataset } from "../src/lib/data/seed";
import {
  calculateProjectKPIs,
  evaluateDeliveryReadiness,
  getEffectiveProcurementStatus,
  isProcurementOverdue,
  validateVehicleStatusTransition,
} from "../src/lib/domain/rules";
import { runSupplierDelaySimulation } from "../src/lib/domain/risk-simulator";

describe("Seed Data Integrity", () => {
  const dataset = buildDemoDataset();

  it("contains exactly 44 vehicles (33 x 4x4, 11 x 6x4)", () => {
    assert.equal(dataset.vehicles.length, 44);
    assert.equal(dataset.vehicles.filter((v) => v.configurationType === "4x4").length, 33);
    assert.equal(dataset.vehicles.filter((v) => v.configurationType === "6x4").length, 11);
  });

  it("contains minimum required suppliers, components, procurement items, and batches", () => {
    assert.ok(dataset.suppliers.length >= 4);
    assert.ok(dataset.components.length >= 8);
    assert.ok(dataset.procurementItems.length >= 15);
    assert.equal(dataset.deliveryBatches.length, 4);
    assert.ok(dataset.riskScenarios.length >= 2);
  });

  it("keeps delivered vehicles consistent with Delivery Readiness Gate", () => {
    const delivered = dataset.vehicles.filter((v) => v.productionStatus === "Delivered");
    assert.ok(delivered.length > 0);
    for (const v of delivered) {
      const readiness = evaluateDeliveryReadiness(dataset, v.id);
      assert.equal(
        readiness.isEligible,
        true,
        `Delivered vehicle ${v.id} failed readiness check: ${readiness.reasons.join("; ")}`
      );
      assert.equal(readiness.missingProductionStages.length, 0);
      assert.equal(readiness.missingMandatoryComponents.length, 0);
      assert.equal(readiness.failedQualityChecks.length, 0);
    }
  });

  it("keeps Ready for Delivery vehicles eligible under Delivery Readiness Gate", () => {
    const ready = dataset.vehicles.filter((v) => v.productionStatus === "Ready for Delivery");
    assert.ok(ready.length > 0);
    for (const v of ready) {
      const readiness = evaluateDeliveryReadiness(dataset, v.id);
      assert.equal(
        readiness.isEligible,
        true,
        `Ready vehicle ${v.id} failed readiness check: ${readiness.reasons.join("; ")}`
      );
    }
  });

  it("assigns every vehicle to exactly one delivery batch", () => {
    const seen = new Set<string>();
    for (const batch of dataset.deliveryBatches) {
      for (const vid of batch.vehicleIds) {
        assert.equal(seen.has(vid), false, `Vehicle ${vid} duplicated across batches`);
        seen.add(vid);
      }
    }
    assert.equal(seen.size, 44);
  });
});

describe("Domain Rules & Quality/Delivery Gates", () => {
  it("automatically flags past-due incomplete procurement items as Delayed", () => {
    const dataset = buildDemoDataset();
    const delayedCctv = dataset.procurementItems.find((p) => p.id === "PRC-005")!;
    assert.equal(isProcurementOverdue(delayedCctv, dataset.referenceDate), true);
    assert.equal(getEffectiveProcurementStatus(delayedCctv, dataset.referenceDate), "Delayed");

    const deliveredChassis = dataset.procurementItems.find((p) => p.id === "PRC-001")!;
    assert.equal(isProcurementOverdue(deliveredChassis, dataset.referenceDate), false);
    assert.equal(
      getEffectiveProcurementStatus(deliveredChassis, dataset.referenceDate),
      "Delivered"
    );
  });

  it("blocks moving vehicle with failed quality check to Ready for Delivery", () => {
    const dataset = buildDemoDataset();
    const failedVehicle = dataset.vehicles.find((v) => v.id === "PNP-011")!;
    const check = validateVehicleStatusTransition(
      dataset,
      failedVehicle,
      "Ready for Delivery"
    );
    assert.equal(check.allowed, false);
    assert.ok(check.message?.includes("Failed quality check"));
  });

  it("calculates dynamic project KPIs from actual dataset records", () => {
    const dataset = buildDemoDataset();
    const kpis = calculateProjectKPIs(dataset);
    assert.equal(kpis.totalVehicles, 44);
    assert.equal(kpis.count4x4, 33);
    assert.equal(kpis.count6x4, 11);
    assert.equal(kpis.vehiclesDelivered, 4);
    assert.equal(kpis.vehiclesReadyForDelivery, 4);
    assert.equal(kpis.vehiclesCompleted, 8);
    assert.ok(kpis.delayedProcurementItems >= 2);
    assert.ok(kpis.openQualityIssues >= 2);
  });
});

describe("What-If Risk Simulation Engine", () => {
  it("never double-counts vehicles and excludes delivered vehicles", () => {
    const dataset = buildDemoDataset();
    const scenario = runSupplierDelaySimulation(dataset, {
      supplierId: "SUP-BETA",
      componentId: "CMP-CCTV-01",
      delayDays: 15,
    });

    const uniqueIds = new Set(scenario.impacts.map((i) => i.vehicleId));
    assert.equal(uniqueIds.size, scenario.impacts.length);
    assert.equal(uniqueIds.size, scenario.affectedVehicleCount);

    for (const impact of scenario.impacts) {
      assert.notEqual(impact.currentStatus, "Delivered");
    }
    assert.ok(scenario.affectedVehicleCount > 0);
    assert.ok(scenario.recommendedActions.length > 0);
    assert.ok(scenario.calculationNotes.length > 0);
  });

  it("does not mutate the original dataset when simulating", () => {
    const dataset = buildDemoDataset();
    const beforeSnapshot = JSON.stringify(dataset.vehicles);
    runSupplierDelaySimulation(dataset, {
      supplierId: "SUP-GAMMA",
      componentId: "CMP-PUMP-01",
      delayDays: 30,
    });
    const afterSnapshot = JSON.stringify(dataset.vehicles);
    assert.equal(beforeSnapshot, afterSnapshot);
  });
});
