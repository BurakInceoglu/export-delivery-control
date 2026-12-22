"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  History,
  Info,
  Play,
  Save,
  ShieldAlert,
} from "lucide-react";
import { useAppStore } from "@/components/providers/app-store";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  SectionHeader,
  statusBadgeVariant,
} from "@/components/ui/primitives";
import { ALLOWED_DELAY_DAYS } from "@/lib/domain/risk-simulator";
import { exportToCsv, formatDate, formatDateTimeIstanbul } from "@/lib/utils";
import { type RiskScenario } from "@/types/domain";

export default function RiskSimulatorPage() {
  const { dataset, simulateDelay, saveRiskScenario } = useAppStore();

  const [supplierId, setSupplierId] = useState("SUP-BETA");
  const [delayDays, setDelayDays] = useState<number>(15);
  const [scenarioName, setScenarioName] = useState("");

  // Components actually supplied by the selected supplier
  const supplierComponents = useMemo(() => {
    const compIds = new Set(
      dataset.procurementItems
        .filter((p) => p.supplierId === supplierId)
        .map((p) => p.componentId)
    );
    const list = dataset.components.filter((c) => compIds.has(c.id));
    return list.length > 0 ? list : dataset.components;
  }, [dataset.procurementItems, dataset.components, supplierId]);

  const [componentId, setComponentId] = useState(
    supplierComponents.find((c) => c.id === "CMP-CCTV-01")?.id ??
      supplierComponents[0]?.id ??
      ""
  );

  const [activeResult, setActiveResult] = useState<RiskScenario | null>(
    dataset.riskScenarios[0] ?? null
  );

  const handleSupplierChange = (nextSupId: string) => {
    setSupplierId(nextSupId);
    const compIds = new Set(
      dataset.procurementItems
        .filter((p) => p.supplierId === nextSupId)
        .map((p) => p.componentId)
    );
    const firstComp = dataset.components.find((c) => compIds.has(c.id));
    if (firstComp) setComponentId(firstComp.id);
  };

  const handleRun = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId || !componentId) return;
    const result = simulateDelay({
      supplierId,
      componentId,
      delayDays,
      scenarioName: scenarioName.trim() || undefined,
    });
    setActiveResult(result);
  };

  const handleSave = () => {
    if (!activeResult) return;
    saveRiskScenario(activeResult);
    setScenarioName("");
  };

  const isAlreadySaved = activeResult
    ? dataset.riskScenarios.some((s) => s.id === activeResult.id)
    : false;

  const handleExportImpacts = () => {
    if (!activeResult || activeResult.impacts.length === 0) return;
    exportToCsv(
      `risk-scenario-${activeResult.id}.csv`,
      activeResult.impacts.map((imp) => ({
        Scenario: activeResult.name,
        DelayDays: activeResult.delayDays,
        VehicleID: imp.vehicleId,
        Config: imp.configurationType,
        CurrentStatus: imp.currentStatus,
        AffectedStage: imp.affectedStage,
        OriginalPlannedDate: imp.originalPlannedDate,
        ProjectedDate: imp.projectedDate,
        ImpactDays: imp.impactDays,
        RiskLevel: imp.riskLevel,
        AffectedBatch: imp.affectedBatchId ?? "",
        OpenQualityChecks: imp.affectedQualityChecks,
        Explanation: imp.explanation,
      }))
    );
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="What-If Risk Simulator"
        description="Deterministic impact engine — evaluate how a supplier delay affects vehicles, stages, quality checks, and delivery batches without modifying live project data."
      />

      {/* Simulation Control Panel */}
      <Card>
        <CardHeader
          title="Scenario Configuration"
          subtitle="Select a supplier, component, and delay horizon to calculate cascading operational impact."
        />
        <form onSubmit={handleRun} className="grid grid-cols-1 gap-3 p-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-3">
            <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
              Supplier (Simulated)
            </label>
            <select
              value={supplierId}
              onChange={(e) => handleSupplierChange(e.target.value)}
              className="h-9 w-full rounded border border-[#dce3ea] bg-white px-2.5 text-[12px]"
            >
              {dataset.suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.performanceStatus})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
              Critical Component
            </label>
            <select
              value={componentId}
              onChange={(e) => setComponentId(e.target.value)}
              className="h-9 w-full rounded border border-[#dce3ea] bg-white px-2.5 text-[12px]"
            >
              {supplierComponents.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} [{c.criticality}]
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
              Delay Duration
            </label>
            <div className="grid grid-cols-4 gap-1">
              {ALLOWED_DELAY_DAYS.map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setDelayDays(days)}
                  className={`h-9 rounded border text-[11.5px] font-semibold transition-colors cursor-pointer ${
                    delayDays === days
                      ? "border-[#14243a] bg-[#14243a] text-white"
                      : "border-[#dce3ea] bg-white text-[#172435] hover:bg-slate-50"
                  }`}
                >
                  {days}d
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
              Scenario Label (Optional)
            </label>
            <input
              type="text"
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
              placeholder="e.g. CCTV Customs Slip"
              className="h-9 w-full rounded border border-[#dce3ea] px-2.5 text-[12px]"
            />
          </div>

          <div className="md:col-span-2">
            <Button type="submit" className="h-9 w-full">
              <Play className="h-3.5 w-3.5 text-[#d69b31]" />
              Run Simulation
            </Button>
          </div>
        </form>
      </Card>

      {/* Active Result */}
      {activeResult && (
        <div className="space-y-4">
          {/* Summary KPI Strip */}
          <Card className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#eef2f6] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-[#d69b31]" />
                  <h2 className="text-[15px] font-semibold text-[#14243a]">
                    {activeResult.name}
                  </h2>
                  <Badge variant={statusBadgeVariant(activeResult.overallRiskLevel)}>
                    Risk: {activeResult.overallRiskLevel}
                  </Badge>
                </div>
                <p className="mt-1 text-[11.5px] text-[#64748b]">
                  Read-only projection. Live project records are untouched until approved outside simulation.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {activeResult.impacts.length > 0 && (
                  <Button variant="outline" size="sm" onClick={handleExportImpacts}>
                    <Download className="h-3.5 w-3.5" />
                    Export Impacts CSV
                  </Button>
                )}
                <Button
                  size="sm"
                  disabled={isAlreadySaved}
                  onClick={handleSave}
                >
                  {isAlreadySaved ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Saved in History
                    </>
                  ) : (
                    <>
                      <Save className="h-3.5 w-3.5" />
                      Save Scenario
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded border border-[#dce3ea] bg-[#f5f7fa] p-3">
                <div className="text-[10.5px] uppercase tracking-wider text-[#64748b]">
                  Delay Applied
                </div>
                <div className="mt-1 text-[22px] font-bold text-[#14243a] tabular-nums">
                  {activeResult.delayDays} Days
                </div>
              </div>
              <div className="rounded border border-[#dce3ea] bg-[#f5f7fa] p-3">
                <div className="text-[10.5px] uppercase tracking-wider text-[#64748b]">
                  Affected Vehicles
                </div>
                <div
                  className={`mt-1 text-[22px] font-bold tabular-nums ${
                    activeResult.affectedVehicleCount > 0
                      ? "text-[#c74747]"
                      : "text-[#16845b]"
                  }`}
                >
                  {activeResult.affectedVehicleCount}
                </div>
              </div>
              <div className="rounded border border-[#dce3ea] bg-[#f5f7fa] p-3">
                <div className="text-[10.5px] uppercase tracking-wider text-[#64748b]">
                  Affected Work Packages
                </div>
                <div className="mt-1 text-[22px] font-bold text-[#14243a] tabular-nums">
                  {activeResult.affectedWorkPackageCount}
                </div>
                <div className="mt-0.5 truncate text-[10.5px] text-[#64748b]">
                  {activeResult.affectedWorkPackages.join(", ") || "None"}
                </div>
              </div>
              <div className="rounded border border-[#dce3ea] bg-[#f5f7fa] p-3">
                <div className="text-[10.5px] uppercase tracking-wider text-[#64748b]">
                  Delivery Batches at Risk
                </div>
                <div className="mt-1 text-[22px] font-bold text-[#d69b31] tabular-nums">
                  {activeResult.affectedBatchCount}
                </div>
                <div className="mt-0.5 truncate text-[10.5px] text-[#64748b]">
                  {activeResult.affectedBatchIds.join(", ") || "None"}
                </div>
              </div>
            </div>

            {/* Recommended Actions & Deterministic Calculation Trace */}
            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded border border-[#dce3ea] p-3">
                <div className="text-[12px] font-semibold text-[#14243a]">
                  Recommended Actions
                </div>
                <ul className="mt-2 space-y-1.5 text-[12px] text-[#172435]">
                  {activeResult.recommendedActions.map((act, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1d3553]" />
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded border border-[#dce3ea] bg-[#f5f7fa]/70 p-3">
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#14243a]">
                  <Info className="h-3.5 w-3.5 text-[#1d3553]" />
                  How This Impact Was Calculated
                </div>
                <ul className="mt-2 space-y-1 text-[11.5px] text-[#64748b]">
                  {activeResult.calculationNotes.map((note, idx) => (
                    <li key={idx}>• {note}</li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>

          {/* Impacted Vehicles Table */}
          <Card>
            <CardHeader
              title={`Impacted Vehicle Register (${activeResult.impacts.length})`}
              subtitle="Deduplicated unique vehicles. Delivered vehicles and completed stages are excluded."
            />
            {activeResult.impacts.length === 0 ? (
              <div className="px-4 py-8 text-center text-[12px] text-[#64748b]">
                No active vehicles are exposed to this supplier/component delay.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[12px]">
                  <thead className="border-b border-[#dce3ea] bg-[#f5f7fa] text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                    <tr>
                      <th className="px-3.5 py-2.5">Vehicle</th>
                      <th className="px-3 py-2.5">Config</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5">Stage</th>
                      <th className="px-3 py-2.5">Original Plan</th>
                      <th className="px-3 py-2.5">Projected Date</th>
                      <th className="px-3 py-2.5">Batch</th>
                      <th className="px-3 py-2.5">Risk</th>
                      <th className="px-3.5 py-2.5">Explanation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef2f6]">
                    {activeResult.impacts.map((imp) => (
                      <tr key={imp.vehicleId} className="hover:bg-slate-50">
                        <td className="px-3.5 py-2 font-mono text-[11.5px] font-semibold text-[#14243a]">
                          <Link href={`/vehicles/${imp.vehicleId}`} className="hover:underline">
                            {imp.vehicleId}
                          </Link>
                        </td>
                        <td className="px-3 py-2">
                          <Badge variant="navy">{imp.configurationType}</Badge>
                        </td>
                        <td className="px-3 py-2">
                          <Badge variant={statusBadgeVariant(imp.currentStatus)}>
                            {imp.currentStatus}
                          </Badge>
                        </td>
                        <td className="px-3 py-2">{imp.affectedStage}</td>
                        <td className="px-3 py-2 tabular-nums text-[11.5px]">
                          {formatDate(imp.originalPlannedDate)}
                        </td>
                        <td className="px-3 py-2 tabular-nums text-[11.5px] font-semibold text-[#c74747]">
                          {formatDate(imp.projectedDate)}
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px]">
                          {imp.affectedBatchId ?? "—"}
                        </td>
                        <td className="px-3 py-2">
                          <Badge variant={statusBadgeVariant(imp.riskLevel)}>
                            {imp.riskLevel}
                          </Badge>
                        </td>
                        <td className="px-3.5 py-2 text-[11px] text-[#64748b] max-w-xs">
                          {imp.explanation}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Saved Scenario History */}
      <Card>
        <CardHeader
          title="Saved Scenario History"
          subtitle="Click any scenario to review its calculated impact breakdown."
          action={
            <span className="inline-flex items-center gap-1 text-[11px] text-[#64748b]">
              <History className="h-3.5 w-3.5" />
              {dataset.riskScenarios.length} saved
            </span>
          }
        />
        <div className="divide-y divide-[#eef2f6]">
          {dataset.riskScenarios.map((scn) => (
            <button
              key={scn.id}
              onClick={() => setActiveResult(scn)}
              className={`flex w-full flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-slate-50 cursor-pointer ${
                activeResult?.id === scn.id ? "bg-[#14243a]/5" : ""
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10.5px] text-[#64748b]">{scn.id}</span>
                  <span className="text-[12.5px] font-semibold text-[#172435]">
                    {scn.name}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-[#64748b]">
                  Delay: {scn.delayDays}d · Affected Vehicles: {scn.affectedVehicleCount} · Batches:{" "}
                  {scn.affectedBatchCount} · Saved {formatDateTimeIstanbul(scn.createdAt)}
                </div>
              </div>
              <Badge variant={statusBadgeVariant(scn.overallRiskLevel)}>
                {scn.overallRiskLevel}
              </Badge>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
