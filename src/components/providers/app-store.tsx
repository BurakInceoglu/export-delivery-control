"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  type ActivityLog,
  type DeliveryBatch,
  type DemoDataset,
  type ProcurementItem,
  type ProcurementStatus,
  type ProjectKPIs,
  type QualityCheck,
  type QualityCheckStatus,
  type RiskScenario,
  type StageStatus,
  type UserRole,
  type VehicleStatus,
} from "@/types/domain";
import { getActiveRepository } from "@/lib/data/repository";
import {
  calculateProjectKPIs,
  deriveVehicleQualityStatus,
  evaluateDeliveryReadiness,
  validateVehicleStatusTransition,
} from "@/lib/domain/rules";
import { runSupplierDelaySimulation, type SimulationInput } from "@/lib/domain/risk-simulator";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "error" | "warning" | "info";
}

interface ActionResult {
  ok: boolean;
  message: string;
}

interface AppStoreContextValue {
  dataset: DemoDataset;
  kpis: ProjectKPIs;
  isHydrated: boolean;
  activeRole: UserRole;
  setActiveRole: (role: UserRole) => void;
  globalSearch: string;
  setGlobalSearch: (query: string) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, "id">) => void;

  // Mutations (all persisted + logged)
  updateVehicleStatus: (
    vehicleId: string,
    nextStatus: VehicleStatus,
    note?: string
  ) => ActionResult;
  updateVehicleNotes: (vehicleId: string, notes: string) => ActionResult;
  toggleVehicleDocuments: (vehicleId: string, complete: boolean) => ActionResult;
  updateMilestoneStatus: (
    milestoneId: string,
    status: StageStatus,
    actualDate: string | null,
    notes?: string
  ) => ActionResult;
  updateQualityCheck: (
    checkId: string,
    patch: {
      status: QualityCheckStatus;
      evidenceReference?: string | null;
      failureReason?: string | null;
      notes?: string;
    }
  ) => ActionResult;
  createProcurementItem: (input: {
    supplierId: string;
    componentId: string;
    orderedQuantity: number;
    deliveredQuantity: number;
    orderDate: string;
    plannedDeliveryDate: string;
    procurementStatus: ProcurementStatus;
    criticality: ProcurementItem["criticality"];
    notes?: string;
  }) => ActionResult;
  updateProcurementItem: (
    id: string,
    patch: Partial<
      Pick<
        ProcurementItem,
        | "deliveredQuantity"
        | "plannedDeliveryDate"
        | "actualDeliveryDate"
        | "procurementStatus"
        | "notes"
      >
    >
  ) => ActionResult;
  createDeliveryBatch: (input: {
    name: string;
    plannedDeliveryDate: string;
    destinationReference: string;
    notes?: string;
  }) => ActionResult;
  assignVehicleToBatch: (vehicleId: string, targetBatchId: string) => ActionResult;
  updateBatchStatus: (batchId: string, status: DeliveryBatch["status"]) => ActionResult;
  simulateDelay: (input: SimulationInput) => RiskScenario;
  saveRiskScenario: (scenario: RiskScenario) => ActionResult;
  resetDemoData: () => void;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

function makeLog(
  dataset: DemoDataset,
  entry: Omit<ActivityLog, "id" | "projectId" | "createdAt">
): ActivityLog {
  return {
    id: `ACT-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    projectId: dataset.project.id,
    createdAt: new Date().toISOString(),
    ...entry,
  };
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const repository = useMemo(() => getActiveRepository(), []);
  const [dataset, setDataset] = useState<DemoDataset>(() => repository.load());
  const [isHydrated, setIsHydrated] = useState(false);
  const [activeRole, setActiveRole] = useState<UserRole>("Project Manager");
  const [globalSearch, setGlobalSearch] = useState("");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    setDataset(repository.load());
    setIsHydrated(true);
  }, [repository]);

  const persist = useCallback(
    (updater: (prev: DemoDataset) => DemoDataset) => {
      setDataset((prev) => {
        const next = updater(prev);
        repository.save(next);
        return next;
      });
    },
    [repository]
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, "id">) => {
    const id = `tst-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [{ id, ...toast }, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const kpis = useMemo(() => calculateProjectKPIs(dataset), [dataset]);

  const updateVehicleStatus = useCallback(
    (vehicleId: string, nextStatus: VehicleStatus, note?: string): ActionResult => {
      const vehicle = dataset.vehicles.find((v) => v.id === vehicleId);
      if (!vehicle) return { ok: false, message: "Vehicle not found." };

      const validation = validateVehicleStatusTransition(dataset, vehicle, nextStatus);
      if (!validation.allowed) {
        const msg = validation.message ?? "Status transition blocked by business rule.";
        pushToast({ title: "Transition Blocked", description: msg, variant: "error" });
        return { ok: false, message: msg };
      }

      const now = new Date().toISOString();
      persist((prev) => ({
        ...prev,
        vehicles: prev.vehicles.map((v) => {
          if (v.id !== vehicleId) return v;
          const progressMap: Partial<Record<VehicleStatus, number>> = {
            Planned: 5,
            Engineering: 18,
            Procurement: 30,
            Production: Math.max(v.productionProgress, 50),
            Integration: Math.max(v.productionProgress, 68),
            "Quality Control": Math.max(v.productionProgress, 88),
            "Ready for Delivery": 100,
            Delivered: 100,
            Blocked: v.productionProgress,
          };
          return {
            ...v,
            productionStatus: nextStatus,
            productionProgress: progressMap[nextStatus] ?? v.productionProgress,
            hasCriticalBlocker: nextStatus === "Blocked",
            deliveryReadiness:
              nextStatus === "Ready for Delivery" || nextStatus === "Delivered",
            actualCompletionDate:
              nextStatus === "Delivered"
                ? v.actualCompletionDate ?? prev.referenceDate
                : v.actualCompletionDate,
            notes: note ? `${note}` : v.notes,
            updatedAt: now,
          };
        }),
        activityLogs: [
          makeLog(prev, {
            entityType: "Vehicle",
            entityId: vehicleId,
            action: "STATUS_CHANGED",
            summary: `${vehicleId} moved from ${vehicle.productionStatus} to ${nextStatus}`,
            details: note,
            actorName: `${activeRole} (Demo)`,
            actorRole: activeRole,
          }),
          ...prev.activityLogs,
        ],
      }));

      pushToast({
        title: "Vehicle Status Updated",
        description: `${vehicleId} is now ${nextStatus}.`,
        variant: "success",
      });
      return { ok: true, message: "Status updated." };
    },
    [dataset, persist, pushToast, activeRole]
  );

  const updateVehicleNotes = useCallback(
    (vehicleId: string, notes: string): ActionResult => {
      const now = new Date().toISOString();
      persist((prev) => ({
        ...prev,
        vehicles: prev.vehicles.map((v) =>
          v.id === vehicleId ? { ...v, notes, updatedAt: now } : v
        ),
      }));
      pushToast({ title: "Notes Saved", description: vehicleId, variant: "success" });
      return { ok: true, message: "Notes saved." };
    },
    [persist, pushToast]
  );

  const toggleVehicleDocuments = useCallback(
    (vehicleId: string, complete: boolean): ActionResult => {
      const now = new Date().toISOString();
      persist((prev) => ({
        ...prev,
        vehicles: prev.vehicles.map((v) => {
          if (v.id !== vehicleId) return v;
          return { ...v, documentsComplete: complete, updatedAt: now };
        }),
        activityLogs: [
          makeLog(prev, {
            entityType: "Vehicle",
            entityId: vehicleId,
            action: "DOCUMENTS_UPDATED",
            summary: `${vehicleId} export documentation marked ${complete ? "Complete" : "Incomplete"}`,
            actorName: `${activeRole} (Demo)`,
            actorRole: activeRole,
          }),
          ...prev.activityLogs,
        ],
      }));
      pushToast({
        title: "Documentation Updated",
        description: `${vehicleId} documentation marked ${complete ? "Complete" : "Incomplete"}.`,
        variant: "info",
      });
      return { ok: true, message: "Documentation status updated." };
    },
    [persist, pushToast, activeRole]
  );

  const updateMilestoneStatus = useCallback(
    (
      milestoneId: string,
      status: StageStatus,
      actualDate: string | null,
      notes?: string
    ): ActionResult => {
      const now = new Date().toISOString();
      persist((prev) => {
        const target = prev.productionMilestones.find((m) => m.id === milestoneId);
        if (!target) return prev;
        const updatedMilestones = prev.productionMilestones.map((m) =>
          m.id === milestoneId
            ? {
                ...m,
                status,
                actualDate: status === "Completed" ? actualDate ?? prev.referenceDate : actualDate,
                notes: notes ?? m.notes,
                updatedAt: now,
              }
            : m
        );
        return {
          ...prev,
          productionMilestones: updatedMilestones,
          activityLogs: [
            makeLog(prev, {
              entityType: "Vehicle",
              entityId: target.vehicleId,
              action: "MILESTONE_UPDATED",
              summary: `${target.vehicleId} ${target.stage} stage set to ${status}`,
              actorName: `${activeRole} (Demo)`,
              actorRole: activeRole,
            }),
            ...prev.activityLogs,
          ],
        };
      });
      pushToast({ title: "Milestone Updated", variant: "success" });
      return { ok: true, message: "Milestone updated." };
    },
    [persist, pushToast, activeRole]
  );

  const updateQualityCheck = useCallback(
    (
      checkId: string,
      patch: {
        status: QualityCheckStatus;
        evidenceReference?: string | null;
        failureReason?: string | null;
        notes?: string;
      }
    ): ActionResult => {
      const existing = dataset.qualityChecks.find((q) => q.id === checkId);
      if (!existing) return { ok: false, message: "Quality check not found." };

      if (patch.status === "Failed" && !patch.failureReason?.trim()) {
        return {
          ok: false,
          message: "A failure reason is required when marking a quality check as Failed.",
        };
      }
      if (
        existing.status === "Failed" &&
        patch.status !== "Failed" &&
        !patch.notes?.trim()
      ) {
        return {
          ok: false,
          message: "Please provide a corrective action note when changing a failed check.",
        };
      }

      const now = new Date().toISOString();
      persist((prev) => {
        const nextChecks: QualityCheck[] = prev.qualityChecks.map((q) => {
          if (q.id !== checkId) return q;
          return {
            ...q,
            status: patch.status,
            completionDate: patch.status === "Passed" ? prev.referenceDate : q.completionDate,
            evidenceReference:
              patch.evidenceReference !== undefined
                ? patch.evidenceReference
                : q.evidenceReference,
            failureReason:
              patch.status === "Failed"
                ? patch.failureReason ?? q.failureReason
                : patch.failureReason !== undefined
                  ? patch.failureReason
                  : q.failureReason,
            notes: patch.notes !== undefined ? patch.notes : q.notes,
            updatedAt: now,
          };
        });

        const vehicleChecks = nextChecks.filter((q) => q.vehicleId === existing.vehicleId);
        const derivedStatus = deriveVehicleQualityStatus(vehicleChecks);

        const nextVehicles = prev.vehicles.map((v) => {
          if (v.id !== existing.vehicleId) return v;
          const readiness = evaluateDeliveryReadiness(
            { ...prev, qualityChecks: nextChecks },
            v.id
          );
          return {
            ...v,
            qualityStatus: derivedStatus,
            deliveryReadiness: readiness.isEligible,
            updatedAt: now,
          };
        });

        return {
          ...prev,
          qualityChecks: nextChecks,
          vehicles: nextVehicles,
          activityLogs: [
            makeLog(prev, {
              entityType: "QualityCheck",
              entityId: existing.vehicleId,
              action: "QUALITY_UPDATED",
              summary: `${existing.checkCategory} on ${existing.vehicleId} set to ${patch.status}`,
              details: patch.failureReason || patch.notes || undefined,
              actorName: `${activeRole} (Demo)`,
              actorRole: activeRole,
            }),
            ...prev.activityLogs,
          ],
        };
      });

      pushToast({
        title: "Quality Check Updated",
        description: `${existing.vehicleId} — ${existing.checkCategory}: ${patch.status}`,
        variant: patch.status === "Failed" ? "warning" : "success",
      });
      return { ok: true, message: "Quality check updated." };
    },
    [dataset.qualityChecks, persist, pushToast, activeRole]
  );

  const createProcurementItem = useCallback(
    (input: {
      supplierId: string;
      componentId: string;
      orderedQuantity: number;
      deliveredQuantity: number;
      orderDate: string;
      plannedDeliveryDate: string;
      procurementStatus: ProcurementStatus;
      criticality: ProcurementItem["criticality"];
      notes?: string;
    }): ActionResult => {
      const comp = dataset.components.find((c) => c.id === input.componentId);
      if (!comp) return { ok: false, message: "Invalid component selected." };
      const now = new Date().toISOString();
      const id = `PRC-${String(dataset.procurementItems.length + 1).padStart(3, "0")}`;

      const newItem: ProcurementItem = {
        id,
        projectId: dataset.project.id,
        supplierId: input.supplierId,
        componentId: input.componentId,
        orderedQuantity: input.orderedQuantity,
        deliveredQuantity: input.deliveredQuantity,
        orderDate: input.orderDate,
        plannedDeliveryDate: input.plannedDeliveryDate,
        actualDeliveryDate:
          input.procurementStatus === "Delivered" ? dataset.referenceDate : null,
        procurementStatus: input.procurementStatus,
        criticality: input.criticality,
        totalCost: input.orderedQuantity * comp.unitCost,
        currency: "USD",
        notes: input.notes ?? "",
        isSimulated: true,
        createdAt: now,
        updatedAt: now,
      };

      persist((prev) => ({
        ...prev,
        procurementItems: [newItem, ...prev.procurementItems],
        activityLogs: [
          makeLog(prev, {
            entityType: "Procurement",
            entityId: id,
            action: "CREATED",
            summary: `Created procurement item ${id} for ${comp.name} (qty ${input.orderedQuantity})`,
            actorName: `${activeRole} (Demo)`,
            actorRole: activeRole,
          }),
          ...prev.activityLogs,
        ],
      }));
      pushToast({
        title: "Procurement Item Created",
        description: `${id} added to supplier tracking.`,
        variant: "success",
      });
      return { ok: true, message: "Procurement item created." };
    },
    [dataset, persist, pushToast, activeRole]
  );

  const updateProcurementItem = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<
          ProcurementItem,
          | "deliveredQuantity"
          | "plannedDeliveryDate"
          | "actualDeliveryDate"
          | "procurementStatus"
          | "notes"
        >
      >
    ): ActionResult => {
      const now = new Date().toISOString();
      persist((prev) => ({
        ...prev,
        procurementItems: prev.procurementItems.map((p) => {
          if (p.id !== id) return p;
          const nextDelivered = patch.deliveredQuantity ?? p.deliveredQuantity;
          const isComplete = nextDelivered >= p.orderedQuantity;
          return {
            ...p,
            ...patch,
            deliveredQuantity: nextDelivered,
            procurementStatus: isComplete
              ? "Delivered"
              : patch.procurementStatus ?? p.procurementStatus,
            actualDeliveryDate: isComplete
              ? patch.actualDeliveryDate ?? p.actualDeliveryDate ?? prev.referenceDate
              : patch.actualDeliveryDate ?? p.actualDeliveryDate,
            updatedAt: now,
          };
        }),
        activityLogs: [
          makeLog(prev, {
            entityType: "Procurement",
            entityId: id,
            action: "UPDATED",
            summary: `Updated procurement item ${id}`,
            actorName: `${activeRole} (Demo)`,
            actorRole: activeRole,
          }),
          ...prev.activityLogs,
        ],
      }));
      pushToast({ title: "Procurement Updated", description: id, variant: "success" });
      return { ok: true, message: "Procurement item updated." };
    },
    [persist, pushToast, activeRole]
  );

  const createDeliveryBatch = useCallback(
    (input: {
      name: string;
      plannedDeliveryDate: string;
      destinationReference: string;
      notes?: string;
    }): ActionResult => {
      const now = new Date().toISOString();
      const batchNumber = dataset.deliveryBatches.length + 1;
      const id = `BAT-${String(batchNumber).padStart(2, "0")}`;
      const newBatch: DeliveryBatch = {
        id,
        projectId: dataset.project.id,
        name: input.name,
        batchNumber,
        plannedDeliveryDate: input.plannedDeliveryDate,
        actualDeliveryDate: null,
        destinationReference: input.destinationReference,
        status: "Planned",
        vehicleIds: [],
        notes: input.notes ?? "",
        createdAt: now,
        updatedAt: now,
      };
      persist((prev) => ({
        ...prev,
        deliveryBatches: [...prev.deliveryBatches, newBatch],
        activityLogs: [
          makeLog(prev, {
            entityType: "DeliveryBatch",
            entityId: id,
            action: "BATCH_CREATED",
            summary: `Created delivery batch ${id}: ${input.name}`,
            actorName: `${activeRole} (Demo)`,
            actorRole: activeRole,
          }),
          ...prev.activityLogs,
        ],
      }));
      pushToast({ title: "Delivery Batch Created", description: input.name, variant: "success" });
      return { ok: true, message: "Batch created." };
    },
    [dataset, persist, pushToast, activeRole]
  );

  const assignVehicleToBatch = useCallback(
    (vehicleId: string, targetBatchId: string): ActionResult => {
      const now = new Date().toISOString();
      persist((prev) => ({
        ...prev,
        deliveryBatches: prev.deliveryBatches.map((b) => {
          const withoutVehicle = b.vehicleIds.filter((id) => id !== vehicleId);
          if (b.id === targetBatchId) {
            return {
              ...b,
              vehicleIds: [...withoutVehicle, vehicleId].sort(),
              updatedAt: now,
            };
          }
          return { ...b, vehicleIds: withoutVehicle, updatedAt: now };
        }),
        activityLogs: [
          makeLog(prev, {
            entityType: "DeliveryBatch",
            entityId: targetBatchId,
            action: "VEHICLE_REASSIGNED",
            summary: `Assigned ${vehicleId} to ${targetBatchId}`,
            actorName: `${activeRole} (Demo)`,
            actorRole: activeRole,
          }),
          ...prev.activityLogs,
        ],
      }));
      pushToast({
        title: "Vehicle Reassigned",
        description: `${vehicleId} moved to ${targetBatchId}.`,
        variant: "info",
      });
      return { ok: true, message: "Vehicle reassigned." };
    },
    [persist, pushToast, activeRole]
  );

  const updateBatchStatus = useCallback(
    (batchId: string, status: DeliveryBatch["status"]): ActionResult => {
      const now = new Date().toISOString();
      persist((prev) => ({
        ...prev,
        deliveryBatches: prev.deliveryBatches.map((b) =>
          b.id === batchId
            ? {
                ...b,
                status,
                actualDeliveryDate:
                  status === "Delivered" ? prev.referenceDate : b.actualDeliveryDate,
                updatedAt: now,
              }
            : b
        ),
        activityLogs: [
          makeLog(prev, {
            entityType: "DeliveryBatch",
            entityId: batchId,
            action: "STATUS_CHANGED",
            summary: `Batch ${batchId} status updated to ${status}`,
            actorName: `${activeRole} (Demo)`,
            actorRole: activeRole,
          }),
          ...prev.activityLogs,
        ],
      }));
      pushToast({ title: "Batch Status Updated", variant: "success" });
      return { ok: true, message: "Batch status updated." };
    },
    [persist, pushToast, activeRole]
  );

  const simulateDelay = useCallback(
    (input: SimulationInput) => {
      return runSupplierDelaySimulation(dataset, input);
    },
    [dataset]
  );

  const saveRiskScenario = useCallback(
    (scenario: RiskScenario): ActionResult => {
      persist((prev) => ({
        ...prev,
        riskScenarios: [scenario, ...prev.riskScenarios],
        activityLogs: [
          makeLog(prev, {
            entityType: "RiskScenario",
            entityId: scenario.id,
            action: "SCENARIO_SAVED",
            summary: `Saved simulation: ${scenario.name} (${scenario.affectedVehicleCount} vehicles)`,
            actorName: `${activeRole} (Demo)`,
            actorRole: activeRole,
          }),
          ...prev.activityLogs,
        ],
      }));
      pushToast({
        title: "Scenario Saved",
        description: `${scenario.name} added to scenario history.`,
        variant: "success",
      });
      return { ok: true, message: "Scenario saved." };
    },
    [persist, pushToast, activeRole]
  );

  const resetDemoData = useCallback(() => {
    const fresh = repository.reset();
    setDataset(fresh);
    pushToast({
      title: "Demo Data Reset",
      description: "Restored 44 vehicles and baseline simulated records.",
      variant: "info",
    });
  }, [repository, pushToast]);

  const value: AppStoreContextValue = {
    dataset,
    kpis,
    isHydrated,
    activeRole,
    setActiveRole,
    globalSearch,
    setGlobalSearch,
    toasts,
    dismissToast,
    pushToast,
    updateVehicleStatus,
    updateVehicleNotes,
    toggleVehicleDocuments,
    updateMilestoneStatus,
    updateQualityCheck,
    createProcurementItem,
    updateProcurementItem,
    createDeliveryBatch,
    assignVehicleToBatch,
    updateBatchStatus,
    simulateDelay,
    saveRiskScenario,
    resetDemoData,
  };

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore() {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error("useAppStore must be used inside AppStoreProvider");
  }
  return ctx;
}
