"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileCheck2,
  Save,
  ShieldCheck,
} from "lucide-react";
import { useAppStore } from "@/components/providers/app-store";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Modal,
  ProgressBar,
  statusBadgeVariant,
} from "@/components/ui/primitives";
import {
  evaluateDeliveryReadiness,
  getEffectiveProcurementStatus,
} from "@/lib/domain/rules";
import { formatDate } from "@/lib/utils";
import {
  VEHICLE_STATUSES,
  type StageStatus,
  type VehicleStatus,
} from "@/types/domain";

export default function VehicleDetailPage() {
  const params = useParams<{ id: string }>();
  const vehicleId = decodeURIComponent(params.id);
  const {
    dataset,
    updateVehicleStatus,
    updateVehicleNotes,
    toggleVehicleDocuments,
    updateMilestoneStatus,
  } = useAppStore();

  const vehicle = dataset.vehicles.find((v) => v.id === vehicleId);

  const [pendingStatus, setPendingStatus] = useState<VehicleStatus | null>(null);
  const [statusNote, setStatusNote] = useState("");
  const [notesDraft, setNotesDraft] = useState(vehicle?.notes ?? "");
  const [transitionError, setTransitionError] = useState<string | null>(null);

  const readiness = useMemo(
    () => evaluateDeliveryReadiness(dataset, vehicleId),
    [dataset, vehicleId]
  );

  if (!vehicle) {
    return (
      <Card className="p-8 text-center">
        <h2 className="text-[15px] font-semibold text-[#14243a]">Vehicle Not Found</h2>
        <p className="mt-1 text-[12px] text-[#64748b]">
          No simulated record matches ID <code>{vehicleId}</code>.
        </p>
        <Link href="/vehicles" className="mt-4 inline-block text-[12px] font-medium text-[#1d3553] underline">
          Back to Vehicle List
        </Link>
      </Card>
    );
  }

  const milestones = dataset.productionMilestones
    .filter((m) => m.vehicleId === vehicle.id)
    .sort((a, b) => a.stageOrder - b.stageOrder);

  const qualityChecks = dataset.qualityChecks.filter((q) => q.vehicleId === vehicle.id);

  const reqs = dataset.vehicleComponentRequirements
    .filter((r) => r.vehicleId === vehicle.id)
    .map((r) => {
      const comp = dataset.components.find((c) => c.id === r.componentId);
      const proc = dataset.procurementItems.find((p) => p.id === r.procurementItemId);
      const supplier = proc
        ? dataset.suppliers.find((s) => s.id === proc.supplierId)
        : undefined;
      const effStatus = proc
        ? getEffectiveProcurementStatus(proc, dataset.referenceDate)
        : "Planned";
      return { r, comp, proc, supplier, effStatus };
    });

  const batch = dataset.deliveryBatches.find((b) => b.vehicleIds.includes(vehicle.id));

  const confirmStatusChange = () => {
    if (!pendingStatus) return;
    const res = updateVehicleStatus(vehicle.id, pendingStatus, statusNote || undefined);
    if (!res.ok) {
      setTransitionError(res.message);
      return;
    }
    setPendingStatus(null);
    setStatusNote("");
    setTransitionError(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/vehicles"
            className="inline-flex h-8 items-center gap-1 rounded border border-[#dce3ea] bg-white px-2.5 text-[12px] text-[#172435] hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Vehicles
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[18px] font-bold text-[#14243a] font-mono">
                {vehicle.id}
              </h1>
              <Badge variant="navy">{vehicle.configurationType}</Badge>
              <Badge variant={statusBadgeVariant(vehicle.productionStatus)}>
                {vehicle.productionStatus}
              </Badge>
              <Badge variant={statusBadgeVariant(vehicle.riskLevel)}>
                Risk: {vehicle.riskLevel}
              </Badge>
            </div>
            <p className="text-[11.5px] text-[#64748b]">
              Serial: {vehicle.serialNumber} · Department: {vehicle.responsibleDepartment} ·{" "}
              Batch: {batch ? batch.name : "Unassigned"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={vehicle.productionStatus}
            onChange={(e) => {
              const next = e.target.value as VehicleStatus;
              if (next !== vehicle.productionStatus) {
                setTransitionError(null);
                setPendingStatus(next);
              }
            }}
            className="h-8 rounded border border-[#1d3553] bg-white px-2.5 text-[12px] font-medium text-[#14243a]"
            aria-label="Change vehicle status"
          >
            {VEHICLE_STATUSES.map((s) => (
              <option key={s} value={s}>
                Move to: {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Delivery Readiness Gate Banner */}
      <Card
        className={`p-3.5 border-l-4 ${
          readiness.isEligible ? "border-l-[#16845b]" : "border-l-[#d69b31]"
        }`}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            {readiness.isEligible ? (
              <ShieldCheck className="mt-0.5 h-5 w-5 text-[#16845b] shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 text-[#d69b31] shrink-0" />
            )}
            <div>
              <div className="text-[13px] font-semibold text-[#172435]">
                Delivery Readiness Gate:{" "}
                {readiness.isEligible ? "CLEARED FOR DELIVERY" : "HOLD — REQUIREMENTS PENDING"}
              </div>
              <div className="mt-0.5 text-[11.5px] text-[#64748b]">
                {readiness.isEligible
                  ? "All mandatory production stages, components, quality checks, and export documents are complete."
                  : readiness.reasons.join(" · ")}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-28">
              <ProgressBar
                value={readiness.readinessPct}
                tone={readiness.isEligible ? "success" : "warning"}
              />
            </div>
            <span className="text-[13px] font-bold tabular-nums text-[#14243a]">
              {readiness.readinessPct}%
            </span>
          </div>
        </div>
      </Card>

      {/* Process Timeline */}
      <Card>
        <CardHeader
          title="Vehicle Process Timeline"
          subtitle="Engineering → Procurement → Production → Integration → Quality → Delivery"
        />
        <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 lg:grid-cols-6">
          {milestones.map((ms) => (
            <div
              key={ms.id}
              className="flex flex-col justify-between rounded border border-[#dce3ea] bg-[#f5f7fa]/60 p-3"
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold text-[#14243a]">
                    {ms.stageOrder}. {ms.stage}
                  </span>
                  {ms.status === "Completed" && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16845b]" />
                  )}
                </div>
                <div className="mt-1.5">
                  <Badge variant={statusBadgeVariant(ms.status)}>{ms.status}</Badge>
                </div>
                <div className="mt-2 space-y-0.5 text-[10.5px] text-[#64748b]">
                  <div>Plan: {formatDate(ms.plannedDate)}</div>
                  <div>Actual: {formatDate(ms.actualDate)}</div>
                  <div className="truncate">{ms.responsibleDepartment}</div>
                </div>
              </div>
              <select
                value={ms.status}
                onChange={(e) =>
                  updateMilestoneStatus(ms.id, e.target.value as StageStatus, ms.actualDate)
                }
                className="mt-2.5 h-7 w-full rounded border border-[#dce3ea] bg-white px-1.5 text-[10.5px]"
                aria-label={`${ms.stage} status`}
              >
                <option value="Not Started">Not Started</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Delayed">Delayed</option>
                <option value="Blocked">Blocked</option>
              </select>
            </div>
          ))}
        </div>
      </Card>

      {/* Components & Quality Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader
            title="Linked Components & Procurement"
            subtitle="Component supply readiness feeding the Risk Simulator and Delivery Gate"
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11.5px]">
              <thead className="border-b border-[#dce3ea] bg-[#f5f7fa] text-[10px] uppercase tracking-wider text-[#64748b]">
                <tr>
                  <th className="px-3 py-2">Component</th>
                  <th className="px-3 py-2">Supplier</th>
                  <th className="px-3 py-2">Order ID</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f6]">
                {reqs.map(({ r, comp, proc, supplier, effStatus }) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2 font-medium text-[#172435]">
                      {comp?.name ?? r.componentId}
                    </td>
                    <td className="px-3 py-2 text-[#64748b]">
                      {supplier?.name ?? "—"}
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px]">{proc?.id ?? "—"}</td>
                    <td className="px-3 py-2">
                      <Badge variant={statusBadgeVariant(effStatus)}>{effStatus}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader
            title="Quality & Acceptance Checks"
            subtitle="Mandatory checks must pass before Ready for Delivery"
            action={
              <Link
                href={`/quality?vehicle=${vehicle.id}`}
                className="text-[11px] font-medium text-[#1d3553] hover:underline"
              >
                Manage Checks
              </Link>
            }
          />
          <div className="divide-y divide-[#eef2f6]">
            {qualityChecks.map((qc) => (
              <div key={qc.id} className="flex items-center justify-between gap-2 px-3.5 py-2 text-[11.5px]">
                <div className="min-w-0">
                  <div className="font-medium text-[#172435]">
                    {qc.checkCategory}{" "}
                    {!qc.isRequired && (
                      <span className="text-[10px] text-[#64748b]">(Optional)</span>
                    )}
                  </div>
                  {qc.failureReason && (
                    <div className="truncate text-[10.5px] text-[#c74747]">
                      {qc.failureReason}
                    </div>
                  )}
                </div>
                <Badge variant={statusBadgeVariant(qc.status)}>{qc.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Documentation & Notes */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-4 p-4">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[#172435]">
            <FileCheck2 className="h-4 w-4 text-[#1d3553]" />
            Export Documentation Dossier
          </div>
          <p className="mt-1 text-[11.5px] text-[#64748b]">
            Required prior to moving vehicle to Ready for Delivery.
          </p>
          <div className="mt-3 flex items-center justify-between rounded border border-[#dce3ea] bg-[#f5f7fa] p-2.5">
            <span className="text-[12px] font-medium text-[#172435]">
              {vehicle.documentsComplete ? "Complete & Verified" : "Incomplete / Pending"}
            </span>
            <Button
              size="sm"
              variant={vehicle.documentsComplete ? "outline" : "primary"}
              onClick={() => toggleVehicleDocuments(vehicle.id, !vehicle.documentsComplete)}
            >
              {vehicle.documentsComplete ? "Mark Incomplete" : "Mark Complete"}
            </Button>
          </div>
        </Card>

        <Card className="lg:col-span-8 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold text-[#172435]">
              Operational Notes
            </span>
            <Button
              size="sm"
              onClick={() => updateVehicleNotes(vehicle.id, notesDraft)}
            >
              <Save className="h-3.5 w-3.5" />
              Save Notes
            </Button>
          </div>
          <textarea
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            rows={3}
            className="mt-2 w-full rounded border border-[#dce3ea] p-2.5 text-[12px] focus:border-[#1d3553] focus:outline-none"
          />
        </Card>
      </div>

      {/* Confirmation Modal for Status Change */}
      <Modal
        open={pendingStatus !== null}
        onClose={() => {
          setPendingStatus(null);
          setTransitionError(null);
        }}
        title="Confirm Vehicle Status Change"
        subtitle={`Transition ${vehicle.id} from "${vehicle.productionStatus}" to "${pendingStatus}"`}
      >
        <div className="space-y-3 text-[12px]">
          {transitionError && (
            <div className="rounded border border-[#c74747]/40 bg-[#c74747]/10 p-2.5 text-[#a53333]">
              <strong>Gate Validation Failed:</strong> {transitionError}
            </div>
          )}
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
              Reason / Audit Note (optional)
            </label>
            <textarea
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              rows={2}
              placeholder="Document reason for this status transition..."
              className="w-full rounded border border-[#dce3ea] p-2 text-[12px]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setPendingStatus(null);
                setTransitionError(null);
              }}
            >
              Cancel
            </Button>
            <Button onClick={confirmStatusChange}>Confirm Transition</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
