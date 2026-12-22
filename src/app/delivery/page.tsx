"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Plus, ShieldAlert } from "lucide-react";
import { useAppStore } from "@/components/providers/app-store";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Modal,
  ProgressBar,
  SectionHeader,
  statusBadgeVariant,
} from "@/components/ui/primitives";
import { evaluateDeliveryReadiness } from "@/lib/domain/rules";
import { formatDate } from "@/lib/utils";
import { type DeliveryBatch } from "@/types/domain";

export default function DeliveryManagementPage() {
  const {
    dataset,
    createDeliveryBatch,
    assignVehicleToBatch,
    updateBatchStatus,
  } = useAppStore();

  const [selectedBatchId, setSelectedBatchId] = useState(
    dataset.deliveryBatches[0]?.id ?? ""
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [batchName, setBatchName] = useState("");
  const [plannedDate, setPlannedDate] = useState("2027-07-01");
  const [destination, setDestination] = useState("Export Port Terminal B (Simulated)");
  const [batchNotes, setBatchNotes] = useState("");

  const activeBatch =
    dataset.deliveryBatches.find((b) => b.id === selectedBatchId) ??
    dataset.deliveryBatches[0];

  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchName.trim()) return;
    createDeliveryBatch({
      name: batchName.trim(),
      plannedDeliveryDate: plannedDate,
      destinationReference: destination.trim(),
      notes: batchNotes.trim(),
    });
    setBatchName("");
    setBatchNotes("");
    setCreateOpen(false);
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Delivery Management"
        description="Organize export delivery batches, assign vehicles, and verify Delivery Readiness Gate clearance."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            New Delivery Batch
          </Button>
        }
      />

      {/* Batch Cards */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
        {dataset.deliveryBatches.map((batch) => {
          const evals = batch.vehicleIds.map((id) =>
            evaluateDeliveryReadiness(dataset, id)
          );
          const readyCount = evals.filter((e) => e.isEligible).length;
          const avgPct =
            evals.length > 0
              ? Math.round(evals.reduce((s, e) => s + e.readinessPct, 0) / evals.length)
              : 0;
          const selected = activeBatch?.id === batch.id;
          return (
            <button
              key={batch.id}
              onClick={() => setSelectedBatchId(batch.id)}
              className={`rounded-md border p-3.5 text-left transition-colors cursor-pointer ${
                selected
                  ? "border-[#14243a] bg-white ring-1 ring-[#14243a]"
                  : "border-[#dce3ea] bg-white hover:border-[#1d3553]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#64748b]">
                  {batch.id}
                </span>
                <Badge variant={statusBadgeVariant(batch.status)}>{batch.status}</Badge>
              </div>
              <div className="mt-1 text-[13px] font-semibold text-[#14243a]">
                {batch.name}
              </div>
              <div className="mt-0.5 text-[11px] text-[#64748b]">
                Target: {formatDate(batch.plannedDeliveryDate)}
              </div>
              <div className="mt-3 flex items-center gap-2">
                <ProgressBar
                  value={avgPct}
                  tone={
                    batch.status === "Delayed"
                      ? "danger"
                      : avgPct === 100
                        ? "success"
                        : "navy"
                  }
                />
                <span className="text-[11px] font-semibold tabular-nums text-[#14243a]">
                  {avgPct}%
                </span>
              </div>
              <div className="mt-1.5 text-[11px] text-[#64748b]">
                {readyCount}/{batch.vehicleIds.length} vehicles cleared
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Batch Detail Table */}
      {activeBatch && (
        <Card>
          <CardHeader
            title={`${activeBatch.name} (${activeBatch.id})`}
            subtitle={`Destination: ${activeBatch.destinationReference} · Planned: ${formatDate(
              activeBatch.plannedDeliveryDate
            )}`}
            action={
              <select
                value={activeBatch.status}
                onChange={(e) =>
                  updateBatchStatus(
                    activeBatch.id,
                    e.target.value as DeliveryBatch["status"]
                  )
                }
                className="h-8 rounded border border-[#dce3ea] bg-white px-2.5 text-[12px]"
              >
                <option value="Planned">Planned</option>
                <option value="Preparing">Preparing</option>
                <option value="Partially Ready">Partially Ready</option>
                <option value="Ready">Ready</option>
                <option value="In Transit">In Transit</option>
                <option value="Delayed">Delayed</option>
                <option value="Delivered">Delivered</option>
              </select>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12px]">
              <thead className="border-b border-[#dce3ea] bg-[#f5f7fa] text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                <tr>
                  <th className="px-3.5 py-2.5">Vehicle</th>
                  <th className="px-3 py-2.5">Config</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Readiness</th>
                  <th className="px-3 py-2.5">Gate Check</th>
                  <th className="px-3 py-2.5">Open Blockers / Missing Items</th>
                  <th className="px-3.5 py-2.5 text-right">Reassign Batch</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f6]">
                {activeBatch.vehicleIds.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[#64748b]">
                      No vehicles assigned to this batch yet. Reassign a vehicle from another batch.
                    </td>
                  </tr>
                ) : (
                  activeBatch.vehicleIds.map((vid) => {
                    const v = dataset.vehicles.find((x) => x.id === vid);
                    if (!v) return null;
                    const readiness = evaluateDeliveryReadiness(dataset, vid);
                    return (
                      <tr key={vid} className="hover:bg-slate-50">
                        <td className="px-3.5 py-2 font-mono text-[11.5px] font-semibold text-[#14243a]">
                          <Link href={`/vehicles/${vid}`} className="hover:underline">
                            {vid}
                          </Link>
                        </td>
                        <td className="px-3 py-2">
                          <Badge variant="navy">{v.configurationType}</Badge>
                        </td>
                        <td className="px-3 py-2">
                          <Badge variant={statusBadgeVariant(v.productionStatus)}>
                            {v.productionStatus}
                          </Badge>
                        </td>
                        <td className="px-3 py-2 w-32">
                          <div className="flex items-center gap-2">
                            <ProgressBar
                              value={readiness.readinessPct}
                              tone={readiness.isEligible ? "success" : "warning"}
                            />
                            <span className="w-8 text-right text-[11px] tabular-nums">
                              {readiness.readinessPct}%
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          {readiness.isEligible ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#16845b]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Cleared
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#c74747]">
                              <ShieldAlert className="h-3.5 w-3.5" />
                              Held
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-[11px] text-[#64748b] max-w-xs truncate">
                          {readiness.isEligible
                            ? "All requirements complete"
                            : readiness.reasons.join(" · ")}
                        </td>
                        <td className="px-3.5 py-2 text-right">
                          <select
                            value={activeBatch.id}
                            onChange={(e) => assignVehicleToBatch(vid, e.target.value)}
                            className="h-7 rounded border border-[#dce3ea] bg-white px-2 text-[11px]"
                            aria-label={`Assign batch for ${vid}`}
                          >
                            {dataset.deliveryBatches.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.id}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create Batch Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Delivery Batch"
        subtitle="Add a new export handover batch to assign vehicles."
      >
        <form onSubmit={handleCreateBatch} className="space-y-3 text-[12px]">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
              Batch Name
            </label>
            <input
              type="text"
              required
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
              placeholder="e.g. Batch 05 — Reserve Lot"
              className="h-8 w-full rounded border border-[#dce3ea] px-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
              Planned Delivery Date
            </label>
            <input
              type="date"
              required
              value={plannedDate}
              onChange={(e) => setPlannedDate(e.target.value)}
              className="h-8 w-full rounded border border-[#dce3ea] px-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
              Destination Reference
            </label>
            <input
              type="text"
              required
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="h-8 w-full rounded border border-[#dce3ea] px-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
              Notes
            </label>
            <textarea
              value={batchNotes}
              onChange={(e) => setBatchNotes(e.target.value)}
              rows={2}
              className="w-full rounded border border-[#dce3ea] p-2"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Batch</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
