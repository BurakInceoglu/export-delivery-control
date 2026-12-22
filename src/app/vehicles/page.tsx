"use client";

import React, { useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpDown, Download, Eye, Search, Truck } from "lucide-react";
import { useAppStore } from "@/components/providers/app-store";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ProgressBar,
  SectionHeader,
  statusBadgeVariant,
} from "@/components/ui/primitives";
import { exportToCsv, formatDate } from "@/lib/utils";
import { VEHICLE_STATUSES, type RiskLevel, type VehicleConfigCode, type VehicleStatus } from "@/types/domain";

const PAGE_SIZE = 12;

type SortKey = "id" | "productionProgress" | "plannedCompletionDate" | "riskLevel";

const RISK_ORDER: Record<RiskLevel, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

function VehiclesContent() {
  const { dataset, globalSearch } = useAppStore();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState("");
  const [configFilter, setConfigFilter] = useState<"ALL" | VehicleConfigCode>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | VehicleStatus>(
    (searchParams.get("status") as VehicleStatus) || "ALL"
  );
  const [riskFilter, setRiskFilter] = useState<"ALL" | RiskLevel>(
    (searchParams.get("risk") as RiskLevel) || "ALL"
  );
  const [sortKey, setSortKey] = useState<SortKey>("id");
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const effectiveQuery = (query || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return dataset.vehicles
      .filter((v) => {
        if (configFilter !== "ALL" && v.configurationType !== configFilter) return false;
        if (statusFilter !== "ALL" && v.productionStatus !== statusFilter) return false;
        if (riskFilter !== "ALL" && v.riskLevel !== riskFilter) return false;
        if (effectiveQuery) {
          const hay = `${v.id} ${v.serialNumber} ${v.configurationType} ${v.productionStatus} ${v.currentStage} ${v.responsibleDepartment}`.toLowerCase();
          if (!hay.includes(effectiveQuery)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortKey === "id") cmp = a.id.localeCompare(b.id);
        else if (sortKey === "productionProgress")
          cmp = a.productionProgress - b.productionProgress;
        else if (sortKey === "plannedCompletionDate")
          cmp = a.plannedCompletionDate.localeCompare(b.plannedCompletionDate);
        else if (sortKey === "riskLevel")
          cmp = RISK_ORDER[a.riskLevel] - RISK_ORDER[b.riskLevel];
        return sortAsc ? cmp : -cmp;
      });
  }, [dataset.vehicles, configFilter, statusFilter, riskFilter, effectiveQuery, sortKey, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((a) => !a);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const handleExport = () => {
    exportToCsv(
      "export-delivery-control-vehicles.csv",
      filtered.map((v) => ({
        VehicleID: v.id,
        Config: v.configurationType,
        SerialNumber: v.serialNumber,
        Status: v.productionStatus,
        Stage: v.currentStage,
        ProgressPct: v.productionProgress,
        Procurement: v.procurementStatus,
        Quality: v.qualityStatus,
        DeliveryReady: v.deliveryReadiness ? "Yes" : "No",
        RiskLevel: v.riskLevel,
        PlannedStart: v.plannedStartDate,
        PlannedCompletion: v.plannedCompletionDate,
        Department: v.responsibleDepartment,
      }))
    );
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Vehicle Configuration Tracking"
        description="Manage all 44 export vehicles (33 × 4x4, 11 × 6x4) with stage timelines, readiness gates, and status controls."
        actions={
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        }
      />

      {/* Filter Bar */}
      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by ID, serial, stage..."
              className="h-8 w-full rounded border border-[#dce3ea] bg-[#f5f7fa] pl-8 pr-2.5 text-[12px] focus:border-[#1d3553] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={configFilter}
            onChange={(e) => {
              setConfigFilter(e.target.value as "ALL" | VehicleConfigCode);
              setPage(1);
            }}
            className="h-8 rounded border border-[#dce3ea] bg-white px-2.5 text-[12px]"
          >
            <option value="ALL">All Configs (4x4 / 6x4)</option>
            <option value="4x4">4x4 (33 units)</option>
            <option value="6x4">6x4 (11 units)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "ALL" | VehicleStatus);
              setPage(1);
            }}
            className="h-8 rounded border border-[#dce3ea] bg-white px-2.5 text-[12px]"
          >
            <option value="ALL">All Statuses</option>
            {VEHICLE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={riskFilter}
            onChange={(e) => {
              setRiskFilter(e.target.value as "ALL" | RiskLevel);
              setPage(1);
            }}
            className="h-8 rounded border border-[#dce3ea] bg-white px-2.5 text-[12px]"
          >
            <option value="ALL">All Risk Levels</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          {(configFilter !== "ALL" || statusFilter !== "ALL" || riskFilter !== "ALL" || query) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery("");
                setConfigFilter("ALL");
                setStatusFilter("ALL");
                setRiskFilter("ALL");
                setPage(1);
              }}
            >
              Reset Filters
            </Button>
          )}

          <div className="ml-auto text-[11.5px] text-[#64748b] tabular-nums">
            Showing {filtered.length} of {dataset.vehicles.length} vehicles
          </div>
        </div>
      </Card>

      {/* Enterprise Data Table */}
      <Card>
        {pageRows.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="No vehicles match your filters"
            description="Adjust search terms or reset configuration, status, and risk filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12px]">
              <thead className="border-b border-[#dce3ea] bg-[#f5f7fa] text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                <tr>
                  <th className="px-3.5 py-2.5">
                    <button
                      onClick={() => toggleSort("id")}
                      className="inline-flex items-center gap-1 hover:text-[#14243a] cursor-pointer"
                    >
                      Vehicle ID
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">Config</th>
                  <th className="px-3 py-2.5">Serial No.</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Stage</th>
                  <th className="px-3 py-2.5 w-32">
                    <button
                      onClick={() => toggleSort("productionProgress")}
                      className="inline-flex items-center gap-1 hover:text-[#14243a] cursor-pointer"
                    >
                      Progress
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">Procurement</th>
                  <th className="px-3 py-2.5">Quality</th>
                  <th className="px-3 py-2.5">
                    <button
                      onClick={() => toggleSort("plannedCompletionDate")}
                      className="inline-flex items-center gap-1 hover:text-[#14243a] cursor-pointer"
                    >
                      Planned Finish
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">
                    <button
                      onClick={() => toggleSort("riskLevel")}
                      className="inline-flex items-center gap-1 hover:text-[#14243a] cursor-pointer"
                    >
                      Risk
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3.5 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f6]">
                {pageRows.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/80">
                    <td className="px-3.5 py-2 font-mono text-[11.5px] font-semibold text-[#14243a]">
                      <Link href={`/vehicles/${v.id}`} className="hover:underline">
                        {v.id}
                      </Link>
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant="navy">{v.configurationType}</Badge>
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px] text-[#64748b]">
                      {v.serialNumber}
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant={statusBadgeVariant(v.productionStatus)}>
                        {v.productionStatus}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 text-[#172435]">{v.currentStage}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <ProgressBar
                          value={v.productionProgress}
                          tone={
                            v.productionStatus === "Blocked"
                              ? "danger"
                              : v.productionProgress === 100
                                ? "success"
                                : "navy"
                          }
                        />
                        <span className="w-8 text-right text-[11px] tabular-nums text-[#64748b]">
                          {v.productionProgress}%
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant={statusBadgeVariant(v.procurementStatus)}>
                        {v.procurementStatus}
                      </Badge>
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant={statusBadgeVariant(v.qualityStatus)}>
                        {v.qualityStatus}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 text-[11.5px] tabular-nums text-[#172435]">
                      {formatDate(v.plannedCompletionDate)}
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant={statusBadgeVariant(v.riskLevel)}>
                        {v.riskLevel}
                      </Badge>
                    </td>
                    <td className="px-3.5 py-2 text-right">
                      <Link
                        href={`/vehicles/${v.id}`}
                        className="inline-flex h-7 items-center gap-1 rounded border border-[#dce3ea] bg-white px-2 text-[11px] font-medium text-[#14243a] hover:bg-slate-50"
                      >
                        <Eye className="h-3 w-3" />
                        Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-[#dce3ea] px-4 py-2.5 text-[11.5px] text-[#64748b]">
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default function VehiclesPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded bg-slate-200" />}>
      <VehiclesContent />
    </Suspense>
  );
}
