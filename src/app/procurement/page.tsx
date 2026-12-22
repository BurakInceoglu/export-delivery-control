"use client";

import React, { useMemo, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Download, Plus, Search, Package } from "lucide-react";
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
import {
  getDaysOverdue,
  getEffectiveProcurementStatus,
} from "@/lib/domain/rules";
import { exportToCsv, formatCurrencyUSD, formatDate } from "@/lib/utils";
import {
  PROCUREMENT_STATUSES,
  type CriticalityLevel,
  type ProcurementItem,
  type ProcurementStatus,
} from "@/types/domain";

function ProcurementContent() {
  const {
    dataset,
    globalSearch,
    createProcurementItem,
    updateProcurementItem,
  } = useAppStore();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | ProcurementStatus>(
    (searchParams.get("status") as ProcurementStatus) || "ALL"
  );
  const [supplierFilter, setSupplierFilter] = useState("ALL");
  const [createOpen, setCreateOpen] = useState(false);
  const [editItem, setEditItem] = useState<ProcurementItem | null>(null);

  // Create form state
  const [supplierId, setSupplierId] = useState(dataset.suppliers[0]?.id ?? "");
  const [componentId, setComponentId] = useState(dataset.components[0]?.id ?? "");
  const [orderedQty, setOrderedQty] = useState(10);
  const [deliveredQty, setDeliveredQty] = useState(0);
  const [orderDate, setOrderDate] = useState(dataset.referenceDate);
  const [plannedDate, setPlannedDate] = useState("2027-02-15");
  const [criticality, setCriticality] = useState<CriticalityLevel>("High");
  const [formNotes, setFormNotes] = useState("");

  // Edit form state
  const [editDeliveredQty, setEditDeliveredQty] = useState(0);
  const [editPlannedDate, setEditPlannedDate] = useState("");
  const [editStatus, setEditStatus] = useState<ProcurementStatus>("Ordered");
  const [editNotes, setEditNotes] = useState("");

  const effectiveQuery = (query || globalSearch).trim().toLowerCase();

  const rows = useMemo(() => {
    return dataset.procurementItems
      .map((item) => {
        const effStatus = getEffectiveProcurementStatus(item, dataset.referenceDate);
        const supplier = dataset.suppliers.find((s) => s.id === item.supplierId);
        const component = dataset.components.find((c) => c.id === item.componentId);
        const daysOverdue =
          effStatus === "Delayed" || effStatus === "Blocked"
            ? getDaysOverdue(item.plannedDeliveryDate, dataset.referenceDate)
            : 0;
        const linkedVehicles = dataset.vehicleComponentRequirements.filter(
          (r) => r.procurementItemId === item.id
        ).length;
        return { item, effStatus, supplier, component, daysOverdue, linkedVehicles };
      })
      .filter(({ item, effStatus, supplier, component }) => {
        if (statusFilter !== "ALL" && effStatus !== statusFilter) return false;
        if (supplierFilter !== "ALL" && item.supplierId !== supplierFilter) return false;
        if (effectiveQuery) {
          const hay = `${item.id} ${supplier?.name ?? ""} ${component?.name ?? ""} ${effStatus}`.toLowerCase();
          if (!hay.includes(effectiveQuery)) return false;
        }
        return true;
      })
      .sort((a, b) => b.daysOverdue - a.daysOverdue || a.item.id.localeCompare(b.item.id));
  }, [dataset, statusFilter, supplierFilter, effectiveQuery]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createProcurementItem({
      supplierId,
      componentId,
      orderedQuantity: Math.max(1, Number(orderedQty)),
      deliveredQuantity: Math.max(0, Number(deliveredQty)),
      orderDate,
      plannedDeliveryDate: plannedDate,
      procurementStatus:
        deliveredQty >= orderedQty
          ? "Delivered"
          : deliveredQty > 0
            ? "Partially Delivered"
            : "Ordered",
      criticality,
      notes: formNotes,
    });
    if (res.ok) {
      setCreateOpen(false);
      setFormNotes("");
      setDeliveredQty(0);
    }
  };

  const openEdit = (item: ProcurementItem) => {
    setEditItem(item);
    setEditDeliveredQty(item.deliveredQuantity);
    setEditPlannedDate(item.plannedDeliveryDate);
    setEditStatus(item.procurementStatus);
    setEditNotes(item.notes);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    updateProcurementItem(editItem.id, {
      deliveredQuantity: Math.max(0, Math.min(editItem.orderedQuantity, Number(editDeliveredQty))),
      plannedDeliveryDate: editPlannedDate,
      procurementStatus: editStatus,
      notes: editNotes,
    });
    setEditItem(null);
  };

  const handleExport = () => {
    exportToCsv(
      "export-delivery-control-procurement.csv",
      rows.map(({ item, effStatus, supplier, component, daysOverdue, linkedVehicles }) => ({
        ProcurementID: item.id,
        Supplier: supplier?.name ?? item.supplierId,
        Component: component?.name ?? item.componentId,
        Criticality: item.criticality,
        OrderedQty: item.orderedQuantity,
        DeliveredQty: item.deliveredQuantity,
        PlannedDelivery: item.plannedDeliveryDate,
        ActualDelivery: item.actualDeliveryDate ?? "",
        EffectiveStatus: effStatus,
        DaysOverdue: daysOverdue,
        LinkedVehicles: linkedVehicles,
        TotalCostUSD: item.totalCost,
      }))
    );
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Supplier Readiness & Procurement"
        description="Track simulated critical components, fictional suppliers, and auto-flagged overdue deliveries linked to vehicle builds."
        actions={
          <>
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Add Procurement Item
            </Button>
          </>
        }
      />

      {/* Supplier Summary Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {dataset.suppliers.map((sup) => {
          const items = dataset.procurementItems.filter((p) => p.supplierId === sup.id);
          const delayed = items.filter((p) => {
            const s = getEffectiveProcurementStatus(p, dataset.referenceDate);
            return s === "Delayed" || s === "Blocked";
          }).length;
          return (
            <button
              key={sup.id}
              onClick={() =>
                setSupplierFilter((cur) => (cur === sup.id ? "ALL" : sup.id))
              }
              className={`rounded-md border p-3 text-left transition-colors cursor-pointer ${
                supplierFilter === sup.id
                  ? "border-[#14243a] bg-[#14243a]/5"
                  : "border-[#dce3ea] bg-white hover:border-[#1d3553]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[12.5px] font-semibold text-[#14243a]">
                  {sup.name}
                </span>
                <Badge variant={statusBadgeVariant(sup.performanceStatus)}>
                  {sup.performanceStatus}
                </Badge>
              </div>
              <div className="mt-1 truncate text-[10.5px] text-[#64748b]">
                {sup.category}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px]">
                <span className="text-[#64748b]">
                  Reliability: <strong>{sup.leadTimeReliabilityPct}%</strong>
                </span>
                {delayed > 0 ? (
                  <span className="font-semibold text-[#c74747]">
                    {delayed} overdue
                  </span>
                ) : (
                  <span className="font-medium text-[#16845b]">On track</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search item, component, supplier..."
              className="h-8 w-full rounded border border-[#dce3ea] bg-[#f5f7fa] pl-8 pr-2.5 text-[12px]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "ALL" | ProcurementStatus)}
            className="h-8 rounded border border-[#dce3ea] bg-white px-2.5 text-[12px]"
          >
            <option value="ALL">All Statuses</option>
            {PROCUREMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={supplierFilter}
            onChange={(e) => setSupplierFilter(e.target.value)}
            className="h-8 rounded border border-[#dce3ea] bg-white px-2.5 text-[12px]"
          >
            <option value="ALL">All Suppliers</option>
            {dataset.suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <div className="ml-auto text-[11.5px] text-[#64748b]">
            {rows.length} record(s)
          </div>
        </div>
      </Card>

      {/* Procurement Table */}
      <Card>
        <CardHeader
          title="Procurement Items"
          subtitle="Items past planned delivery date without full delivery are automatically flagged Delayed."
        />
        {rows.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No procurement records found"
            description="Adjust filters or create a new simulated procurement order."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12px]">
              <thead className="border-b border-[#dce3ea] bg-[#f5f7fa] text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                <tr>
                  <th className="px-3.5 py-2.5">ID</th>
                  <th className="px-3 py-2.5">Component</th>
                  <th className="px-3 py-2.5">Supplier</th>
                  <th className="px-3 py-2.5">Crit.</th>
                  <th className="px-3 py-2.5">Qty (Del/Ord)</th>
                  <th className="px-3 py-2.5">Vehicles</th>
                  <th className="px-3 py-2.5">Planned Delivery</th>
                  <th className="px-3 py-2.5">Total Cost</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3.5 py-2.5 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f6]">
                {rows.map(
                  ({ item, effStatus, supplier, component, daysOverdue, linkedVehicles }) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-3.5 py-2 font-mono text-[11px] font-semibold text-[#14243a]">
                        {item.id}
                      </td>
                      <td className="px-3 py-2">
                        <div className="font-medium text-[#172435]">
                          {component?.name ?? item.componentId}
                        </div>
                        <div className="text-[10.5px] text-[#64748b]">
                          {component?.category}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-[#64748b]">
                        {supplier?.name ?? item.supplierId}
                      </td>
                      <td className="px-3 py-2">
                        <Badge variant={statusBadgeVariant(item.criticality)}>
                          {item.criticality}
                        </Badge>
                      </td>
                      <td className="px-3 py-2 tabular-nums font-medium">
                        {item.deliveredQuantity} / {item.orderedQuantity}
                      </td>
                      <td className="px-3 py-2 tabular-nums text-[#64748b]">
                        {linkedVehicles}
                      </td>
                      <td className="px-3 py-2 text-[11.5px] tabular-nums">
                        {formatDate(item.plannedDeliveryDate)}
                        {daysOverdue > 0 && (
                          <span className="ml-1.5 rounded bg-[#c74747]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#c74747]">
                            +{daysOverdue}d overdue
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 tabular-nums text-[11.5px]">
                        {formatCurrencyUSD(item.totalCost)}
                      </td>
                      <td className="px-3 py-2">
                        <Badge variant={statusBadgeVariant(effStatus)}>
                          {effStatus}
                        </Badge>
                      </td>
                      <td className="px-3.5 py-2 text-right">
                        <Button variant="outline" size="sm" onClick={() => openEdit(item)}>
                          Update
                        </Button>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Create Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Procurement Item"
        subtitle="Create a new simulated purchase order line item."
      >
        <form onSubmit={handleCreate} className="space-y-3 text-[12px]">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
                Supplier
              </label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="h-8 w-full rounded border border-[#dce3ea] px-2"
                required
              >
                {dataset.suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
                Component
              </label>
              <select
                value={componentId}
                onChange={(e) => setComponentId(e.target.value)}
                className="h-8 w-full rounded border border-[#dce3ea] px-2"
                required
              >
                {dataset.components.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
                Ordered Qty
              </label>
              <input
                type="number"
                min={1}
                value={orderedQty}
                onChange={(e) => setOrderedQty(Number(e.target.value))}
                className="h-8 w-full rounded border border-[#dce3ea] px-2"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
                Delivered Qty
              </label>
              <input
                type="number"
                min={0}
                value={deliveredQty}
                onChange={(e) => setDeliveredQty(Number(e.target.value))}
                className="h-8 w-full rounded border border-[#dce3ea] px-2"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
                Order Date
              </label>
              <input
                type="date"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="h-8 w-full rounded border border-[#dce3ea] px-2"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
                Planned Delivery Date
              </label>
              <input
                type="date"
                value={plannedDate}
                onChange={(e) => setPlannedDate(e.target.value)}
                className="h-8 w-full rounded border border-[#dce3ea] px-2"
                required
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
              Criticality
            </label>
            <select
              value={criticality}
              onChange={(e) => setCriticality(e.target.value as CriticalityLevel)}
              className="h-8 w-full rounded border border-[#dce3ea] px-2"
            >
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
              Notes
            </label>
            <textarea
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              rows={2}
              className="w-full rounded border border-[#dce3ea] p-2"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Item</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal
        open={editItem !== null}
        onClose={() => setEditItem(null)}
        title={`Update ${editItem?.id ?? ""}`}
        subtitle="Changes persist locally and recalculate overdue flags automatically."
      >
        {editItem && (
          <form onSubmit={handleSaveEdit} className="space-y-3 text-[12px]">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
                  Delivered Qty (max {editItem.orderedQuantity})
                </label>
                <input
                  type="number"
                  min={0}
                  max={editItem.orderedQuantity}
                  value={editDeliveredQty}
                  onChange={(e) => setEditDeliveredQty(Number(e.target.value))}
                  className="h-8 w-full rounded border border-[#dce3ea] px-2"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
                  Planned Delivery
                </label>
                <input
                  type="date"
                  value={editPlannedDate}
                  onChange={(e) => setEditPlannedDate(e.target.value)}
                  className="h-8 w-full rounded border border-[#dce3ea] px-2"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
                Status
              </label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as ProcurementStatus)}
                className="h-8 w-full rounded border border-[#dce3ea] px-2"
              >
                {PROCUREMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#64748b]">
                Notes
              </label>
              <textarea
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                rows={2}
                className="w-full rounded border border-[#dce3ea] p-2"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditItem(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export default function ProcurementPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded bg-slate-200" />}>
      <ProcurementContent />
    </Suspense>
  );
}
