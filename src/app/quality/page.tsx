"use client";

import React, { useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ClipboardCheck, Download, Search } from "lucide-react";
import { useAppStore } from "@/components/providers/app-store";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Modal,
  SectionHeader,
  statusBadgeVariant,
} from "@/components/ui/primitives";
import { exportToCsv, formatDate } from "@/lib/utils";
import {
  QUALITY_CHECK_CATEGORIES,
  QUALITY_CHECK_STATUSES,
  type QualityCheck,
  type QualityCheckCategory,
  type QualityCheckStatus,
} from "@/types/domain";

const PAGE_SIZE = 20;

function QualityContent() {
  const { dataset, globalSearch, updateQualityCheck } = useAppStore();
  const searchParams = useSearchParams();

  const [vehicleFilter, setVehicleFilter] = useState(
    searchParams.get("vehicle") || ""
  );
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | QualityCheckCategory>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | QualityCheckStatus>(
    (searchParams.get("status") as QualityCheckStatus) || "ALL"
  );
  const [page, setPage] = useState(1);

  const [editing, setEditing] = useState<QualityCheck | null>(null);
  const [nextStatus, setNextStatus] = useState<QualityCheckStatus>("In Progress");
  const [evidenceRef, setEvidenceRef] = useState("");
  const [failureReason, setFailureReason] = useState("");
  const [notes, setNotes] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveVehicle = (vehicleFilter || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return dataset.qualityChecks
      .filter((qc) => {
        if (categoryFilter !== "ALL" && qc.checkCategory !== categoryFilter) return false;
        if (statusFilter !== "ALL" && qc.status !== statusFilter) return false;
        if (effectiveVehicle) {
          const hay = `${qc.vehicleId} ${qc.checkCategory} ${qc.responsibleDepartment}`.toLowerCase();
          if (!hay.includes(effectiveVehicle)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const score = (s: QualityCheckStatus) =>
          s === "Failed" ? 0 : s === "Requires Review" ? 1 : s === "In Progress" ? 2 : 3;
        return (
          score(a.status) - score(b.status) ||
          a.vehicleId.localeCompare(b.vehicleId)
        );
      });
  }, [dataset.qualityChecks, categoryFilter, statusFilter, effectiveVehicle]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const summary = useMemo(() => {
    const all = dataset.qualityChecks;
    return {
      passed: all.filter((q) => q.status === "Passed").length,
      failed: all.filter((q) => q.status === "Failed").length,
      review: all.filter((q) => q.status === "Requires Review").length,
      inProgress: all.filter((q) => q.status === "In Progress").length,
    };
  }, [dataset.qualityChecks]);

  const openEditor = (qc: QualityCheck) => {
    setEditing(qc);
    setNextStatus(qc.status);
    setEvidenceRef(qc.evidenceReference ?? "");
    setFailureReason(qc.failureReason ?? "");
    setNotes(qc.notes ?? "");
    setErrorMsg(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = updateQualityCheck(editing.id, {
      status: nextStatus,
      evidenceReference: evidenceRef || null,
      failureReason: failureReason || null,
      notes,
    });
    if (!res.ok) {
      setErrorMsg(res.message);
      return;
    }
    setEditing(null);
    setErrorMsg(null);
  };

  const handleExport = () => {
    exportToCsv(
      "export-delivery-control-quality.csv",
      filtered.map((q) => ({
        CheckID: q.id,
        VehicleID: q.vehicleId,
        Category: q.checkCategory,
        Required: q.isRequired ? "Yes" : "Optional",
        Status: q.status,
        Department: q.responsibleDepartment,
        PlannedDate: q.plannedDate,
        CompletionDate: q.completionDate ?? "",
        Evidence: q.evidenceReference ?? "",
        FailureReason: q.failureReason ?? "",
      }))
    );
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Quality & Technical Acceptance"
        description="Vehicles cannot move to Ready for Delivery while any mandatory quality check is incomplete or failed."
        actions={
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        }
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-3.5">
          <div className="text-[11px] uppercase tracking-wide text-[#64748b]">Passed Checks</div>
          <div className="mt-1 text-[22px] font-bold text-[#16845b] tabular-nums">
            {summary.passed}
          </div>
        </Card>
        <Card className="p-3.5">
          <div className="text-[11px] uppercase tracking-wide text-[#64748b]">In Progress</div>
          <div className="mt-1 text-[22px] font-bold text-sky-700 tabular-nums">
            {summary.inProgress}
          </div>
        </Card>
        <Card className="p-3.5">
          <div className="text-[11px] uppercase tracking-wide text-[#64748b]">Requires Review</div>
          <div className="mt-1 text-[22px] font-bold text-[#d69b31] tabular-nums">
            {summary.review}
          </div>
        </Card>
        <Card className="p-3.5">
          <div className="text-[11px] uppercase tracking-wide text-[#64748b]">Failed Checks</div>
          <div className="mt-1 text-[22px] font-bold text-[#c74747] tabular-nums">
            {summary.failed}
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]" />
            <input
              type="text"
              value={vehicleFilter}
              onChange={(e) => {
                setVehicleFilter(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by vehicle ID (e.g. PNP-011)..."
              className="h-8 w-full rounded border border-[#dce3ea] bg-[#f5f7fa] pl-8 pr-2.5 text-[12px]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value as "ALL" | QualityCheckCategory);
              setPage(1);
            }}
            className="h-8 rounded border border-[#dce3ea] bg-white px-2.5 text-[12px]"
          >
            <option value="ALL">All Categories</option>
            {QUALITY_CHECK_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "ALL" | QualityCheckStatus);
              setPage(1);
            }}
            className="h-8 rounded border border-[#dce3ea] bg-white px-2.5 text-[12px]"
          >
            <option value="ALL">All Statuses</option>
            {QUALITY_CHECK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <div className="ml-auto text-[11.5px] text-[#64748b] tabular-nums">
            {filtered.length} check(s)
          </div>
        </div>
      </Card>

      {/* Quality Checks Table */}
      <Card>
        <CardHeader
          title="Inspection & Acceptance Register"
          subtitle="Modifying a Failed check requires a corrective reason/note (logged in audit history)."
        />
        {pageRows.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="No quality checks match filters"
            description="Try clearing status or vehicle filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12px]">
              <thead className="border-b border-[#dce3ea] bg-[#f5f7fa] text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                <tr>
                  <th className="px-3.5 py-2.5">Vehicle</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5">Req.</th>
                  <th className="px-3 py-2.5">Department</th>
                  <th className="px-3 py-2.5">Planned</th>
                  <th className="px-3 py-2.5">Evidence</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3.5 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f6]">
                {pageRows.map((qc) => (
                  <tr key={qc.id} className="hover:bg-slate-50">
                    <td className="px-3.5 py-2 font-mono text-[11.5px] font-semibold text-[#14243a]">
                      <Link href={`/vehicles/${qc.vehicleId}`} className="hover:underline">
                        {qc.vehicleId}
                      </Link>
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-medium text-[#172435]">{qc.checkCategory}</div>
                      {qc.failureReason && (
                        <div className="text-[10.5px] text-[#c74747]">
                          {qc.failureReason}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 text-[11px] text-[#64748b]">
                      {qc.isRequired ? "Required" : "Optional"}
                    </td>
                    <td className="px-3 py-2 text-[11.5px] text-[#64748b]">
                      {qc.responsibleDepartment}
                    </td>
                    <td className="px-3 py-2 text-[11.5px] tabular-nums">
                      {formatDate(qc.plannedDate)}
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px] text-[#64748b]">
                      {qc.evidenceReference ?? "—"}
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant={statusBadgeVariant(qc.status)}>{qc.status}</Badge>
                    </td>
                    <td className="px-3.5 py-2 text-right">
                      <Button variant="outline" size="sm" onClick={() => openEditor(qc)}>
                        Update
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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

      {/* Update Quality Check Modal */}
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={`Update Quality Check — ${editing?.vehicleId ?? ""}`}
        subtitle={editing?.checkCategory}
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-3 text-[12px]">
            {errorMsg && (
              <div className="rounded border border-[#c74747]/40 bg-[#c74747]/10 p-2 text-[#a53333]">
                {errorMsg}
              </div>
            )}
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
                Status
              </label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as QualityCheckStatus)}
                className="h-8 w-full rounded border border-[#dce3ea] px-2"
              >
                {QUALITY_CHECK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
                Evidence Reference
              </label>
              <input
                type="text"
                value={evidenceRef}
                onChange={(e) => setEvidenceRef(e.target.value)}
                placeholder="e.g. QA-EV-PNP-011-4"
                className="h-8 w-full rounded border border-[#dce3ea] px-2"
              />
            </div>
            {nextStatus === "Failed" && (
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#c74747]">
                  Failure Reason (Required)
                </label>
                <textarea
                  value={failureReason}
                  onChange={(e) => setFailureReason(e.target.value)}
                  rows={2}
                  required
                  className="w-full rounded border border-[#c74747]/50 p-2"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
                Corrective Action / Notes{" "}
                {editing.status === "Failed" && nextStatus !== "Failed" ? "(Required)" : ""}
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                required={editing.status === "Failed" && nextStatus !== "Failed"}
                placeholder="Describe inspection findings or corrective action..."
                className="w-full rounded border border-[#dce3ea] p-2"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Check</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export default function QualityPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded bg-slate-200" />}>
      <QualityContent />
    </Suspense>
  );
}
