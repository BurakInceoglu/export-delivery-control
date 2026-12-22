"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Package,
  ShieldAlert,
  TrendingUp,
  Truck,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAppStore } from "@/components/providers/app-store";
import {
  Badge,
  Card,
  CardHeader,
  ProgressBar,
  SectionHeader,
  statusBadgeVariant,
} from "@/components/ui/primitives";
import {
  formatCurrencyUSD,
  formatDate,
  formatDateTimeIstanbul,
} from "@/lib/utils";
import {
  getDaysOverdue,
  getEffectiveProcurementStatus,
} from "@/lib/domain/rules";
import { VEHICLE_STATUSES } from "@/types/domain";

const CONFIG_COLORS = ["#14243a", "#3d6a9c"];

export default function ProjectOverviewPage() {
  const { dataset, kpis, isHydrated } = useAppStore();

  const statusDistribution = useMemo(() => {
    return VEHICLE_STATUSES.map((status) => ({
      name: status.replace("Ready for Delivery", "Ready").replace("Quality Control", "QC"),
      fullStatus: status,
      count: dataset.vehicles.filter((v) => v.productionStatus === status).length,
    })).filter((d) => d.count > 0);
  }, [dataset.vehicles]);

  const configData = useMemo(
    () => [
      { name: "4x4 Config", value: kpis.count4x4 },
      { name: "6x4 Config", value: kpis.count6x4 },
    ],
    [kpis.count4x4, kpis.count6x4]
  );

  const stageProgressData = useMemo(() => {
    const stages = [
      "Engineering",
      "Procurement",
      "Production",
      "Integration",
      "Quality",
      "Delivery",
    ] as const;
    return stages.map((stage) => {
      const relevant = dataset.productionMilestones.filter((m) => m.stage === stage);
      const completed = relevant.filter((m) => m.status === "Completed").length;
      const delayed = relevant.filter(
        (m) => m.status === "Delayed" || m.status === "Blocked"
      ).length;
      return {
        stage,
        completed,
        delayed,
        remaining: Math.max(0, relevant.length - completed - delayed),
      };
    });
  }, [dataset.productionMilestones]);

  const criticalItems = useMemo(() => {
    return dataset.procurementItems
      .map((item) => {
        const effStatus = getEffectiveProcurementStatus(item, dataset.referenceDate);
        const supplier = dataset.suppliers.find((s) => s.id === item.supplierId);
        const component = dataset.components.find((c) => c.id === item.componentId);
        const daysOverdue =
          effStatus === "Delayed" || effStatus === "Blocked"
            ? getDaysOverdue(item.plannedDeliveryDate, dataset.referenceDate)
            : 0;
        return { item, effStatus, supplier, component, daysOverdue };
      })
      .filter(
        (row) =>
          row.effStatus !== "Delivered" &&
          (row.item.criticality === "Critical" ||
            row.effStatus === "Delayed" ||
            row.effStatus === "Blocked")
      )
      .sort((a, b) => b.daysOverdue - a.daysOverdue)
      .slice(0, 6);
  }, [dataset]);

  const upcomingBatches = useMemo(() => {
    return [...dataset.deliveryBatches]
      .sort((a, b) => a.plannedDeliveryDate.localeCompare(b.plannedDeliveryDate))
      .slice(0, 4);
  }, [dataset.deliveryBatches]);

  const openActions = useMemo(() => {
    const actions: Array<{
      id: string;
      title: string;
      category: string;
      severity: "Critical" | "High" | "Medium";
      href: string;
    }> = [];
    for (const v of dataset.vehicles.filter((x) => x.productionStatus === "Blocked")) {
      actions.push({
        id: `blk-${v.id}`,
        title: `Resolve production blocker on ${v.id}`,
        category: "Production",
        severity: "Critical",
        href: `/vehicles/${v.id}`,
      });
    }
    for (const qc of dataset.qualityChecks.filter(
      (q) => q.status === "Failed" || q.status === "Requires Review"
    )) {
      actions.push({
        id: `qc-${qc.id}`,
        title: `${qc.checkCategory} (${qc.status}) on ${qc.vehicleId}`,
        category: "Quality",
        severity: qc.status === "Failed" ? "High" : "Medium",
        href: `/quality?vehicle=${qc.vehicleId}`,
      });
    }
    for (const row of criticalItems.filter((r) => r.daysOverdue > 0)) {
      actions.push({
        id: `prc-${row.item.id}`,
        title: `Expedite ${row.component?.name ?? row.item.id} (${row.daysOverdue}d overdue)`,
        category: "Procurement",
        severity: "High",
        href: "/procurement?status=Delayed",
      });
    }
    return actions.slice(0, 6);
  }, [dataset.vehicles, dataset.qualityChecks, criticalItems]);

  if (!isHydrated) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded bg-slate-200" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded bg-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  const kpiCards = [
    {
      label: "Total Vehicles",
      value: kpis.totalVehicles,
      sub: `${kpis.count4x4} × 4x4 · ${kpis.count6x4} × 6x4`,
      icon: Truck,
      href: "/vehicles",
      accent: "text-[#14243a]",
    },
    {
      label: "In Production",
      value: kpis.vehiclesInProduction,
      sub: "Engineering → Quality",
      icon: TrendingUp,
      href: "/vehicles?status=Production",
      accent: "text-sky-700",
    },
    {
      label: "Vehicles Completed",
      value: kpis.vehiclesCompleted,
      sub: `${kpis.vehiclesDelivered} delivered`,
      icon: CheckCircle2,
      href: "/vehicles?status=Delivered",
      accent: "text-[#16845b]",
    },
    {
      label: "Ready for Delivery",
      value: kpis.vehiclesReadyForDelivery,
      sub: "Cleared readiness gate",
      icon: CalendarClock,
      href: "/vehicles?status=Ready%20for%20Delivery",
      accent: "text-[#16845b]",
    },
    {
      label: "Delayed Vehicles",
      value: kpis.delayedVehicles,
      sub: `${kpis.blockedVehicles} blocked`,
      icon: AlertTriangle,
      href: "/vehicles?risk=High",
      accent: kpis.delayedVehicles > 0 ? "text-[#c74747]" : "text-[#16845b]",
    },
    {
      label: "Critical Procurement",
      value: kpis.criticalProcurementItems,
      sub: `${kpis.delayedProcurementItems} overdue/blocked`,
      icon: Package,
      href: "/procurement?status=Delayed",
      accent: kpis.delayedProcurementItems > 0 ? "text-[#c74747]" : "text-[#14243a]",
    },
    {
      label: "Open Quality Issues",
      value: kpis.openQualityIssues,
      sub: "Failed / review required",
      icon: ClipboardCheck,
      href: "/quality?status=Failed",
      accent: kpis.openQualityIssues > 0 ? "text-[#d69b31]" : "text-[#16845b]",
    },
    {
      label: "Overall Progress",
      value: `${kpis.overallProjectProgress}%`,
      sub: `Project Risk: ${kpis.overallRiskLevel}`,
      icon: ShieldAlert,
      href: "/simulator",
      accent:
        kpis.overallRiskLevel === "Critical" || kpis.overallRiskLevel === "High"
          ? "text-[#c74747]"
          : "text-[#14243a]",
    },
  ];

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Project Overview"
        description={`${dataset.project.name} · Public Reference: ${formatCurrencyUSD(
          dataset.project.contractValueUsd
        )} · ${dataset.project.deliveryDurationDays} calendar days (Target ${
          dataset.project.plannedDeliveryYear
        })`}
        actions={
          <>
            <Badge variant={statusBadgeVariant(kpis.overallRiskLevel)}>
              Delivery Risk: {kpis.overallRiskLevel}
            </Badge>
            <Link
              href="/simulator"
              className="inline-flex h-8 items-center gap-1.5 rounded bg-[#14243a] px-3 text-[12px] font-medium text-white hover:bg-[#1d3553]"
            >
              <ShieldAlert className="h-3.5 w-3.5 text-[#d69b31]" />
              Run What-If Simulation
            </Link>
          </>
        }
      />

      {/* Public Reference vs Simulated Separation Strip */}
      <div className="rounded-md border border-[#dce3ea] bg-white px-4 py-2.5 text-[11.5px] text-[#64748b] flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong className="text-[#14243a]">Public Reference:</strong>{" "}
          {formatCurrencyUSD(dataset.project.contractValueUsd)} ·{" "}
          {dataset.project.totalVehicles} vehicles ({dataset.project.count4x4} × 4x4,{" "}
          {dataset.project.count6x4} × 6x4) · {dataset.project.deliveryDurationDays}{" "}
          days · Year {dataset.project.plannedDeliveryYear}
        </span>
        <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[#8a6010] bg-[#d69b31]/15 border border-[#d69b31]/30 rounded px-2 py-0.5">
          All Operational Data Below Is Simulated
        </span>
      </div>

      {/* 8 Dynamic KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group rounded-md border border-[#dce3ea] bg-white p-3.5 shadow-[0_1px_2px_rgba(20,36,58,0.04)] transition-colors hover:border-[#1d3553]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-wide text-[#64748b]">
                  {card.label}
                </span>
                <Icon className="h-4 w-4 text-[#64748b] group-hover:text-[#14243a]" />
              </div>
              <div className={`mt-1.5 text-[22px] font-bold tabular-nums leading-none ${card.accent}`}>
                {card.value}
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#64748b]">
                <span className="truncate">{card.sub}</span>
                <ArrowRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Stage Progress Stacked Chart */}
        <Card className="lg:col-span-5">
          <CardHeader
            title="Production Stage Progress"
            subtitle="Completed, delayed, and remaining vehicles per stage"
          />
          <div className="h-60 p-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageProgressData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5ebf1" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 10, fill: "#64748b" }} />
                <YAxis tick={{ fontSize: 10, fill: "#64748b" }} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, borderColor: "#dce3ea" }} />
                <Bar dataKey="completed" name="Completed" stackId="a" fill="#16845b" />
                <Bar dataKey="delayed" name="Delayed / Blocked" stackId="a" fill="#c74747" />
                <Bar dataKey="remaining" name="Pending / Active" stackId="a" fill="#cbd5e1" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Vehicle Status Breakdown */}
        <Card className="lg:col-span-4">
          <CardHeader
            title="Vehicle Status Breakdown"
            subtitle="Live count across 44 tracked export units"
            action={
              <Link href="/vehicles" className="text-[11px] font-medium text-[#1d3553] hover:underline">
                View all
              </Link>
            }
          />
          <div className="h-60 p-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={statusDistribution}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5ebf1" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: "#64748b" }} />
                <YAxis dataKey="name" type="category" width={78} tick={{ fontSize: 10, fill: "#172435" }} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, borderColor: "#dce3ea" }} />
                <Bar dataKey="count" name="Vehicles" fill="#1d3553" radius={[0, 2, 2, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 4x4 vs 6x4 Configuration Mix */}
        <Card className="lg:col-span-3">
          <CardHeader
            title="Fleet Configuration"
            subtitle="33 × 4x4 · 11 × 6x4"
          />
          <div className="flex h-60 flex-col items-center justify-center p-3">
            <div className="h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={configData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={66}
                    paddingAngle={2}
                  >
                    {configData.map((_, idx) => (
                      <Cell key={idx} fill={CONFIG_COLORS[idx % CONFIG_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex items-center gap-4 text-[11px]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#14243a]" />
                4x4 ({kpis.count4x4}) — 75%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#3d6a9c]" />
                6x4 ({kpis.count6x4}) — 25%
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Bottom Operational Grids */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Critical Procurement Items */}
        <Card className="lg:col-span-7">
          <CardHeader
            title="Critical Procurement Watchlist"
            subtitle="Pending critical items and automatically flagged overdue deliveries"
            action={
              <Link href="/procurement" className="text-[11px] font-medium text-[#1d3553] hover:underline">
                Open Procurement
              </Link>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12px]">
              <thead className="bg-[#f5f7fa] text-[10.5px] uppercase tracking-wider text-[#64748b] border-b border-[#dce3ea]">
                <tr>
                  <th className="px-3.5 py-2">ID</th>
                  <th className="px-3.5 py-2">Component</th>
                  <th className="px-3.5 py-2">Supplier</th>
                  <th className="px-3.5 py-2">Delivered</th>
                  <th className="px-3.5 py-2">Planned</th>
                  <th className="px-3.5 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f6]">
                {criticalItems.map(({ item, effStatus, supplier, component, daysOverdue }) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-3.5 py-2 font-mono text-[11px] font-medium text-[#14243a]">
                      {item.id}
                    </td>
                    <td className="px-3.5 py-2 text-[#172435]">
                      {component?.name ?? item.componentId}
                    </td>
                    <td className="px-3.5 py-2 text-[#64748b]">
                      {supplier?.name ?? item.supplierId}
                    </td>
                    <td className="px-3.5 py-2 tabular-nums">
                      {item.deliveredQuantity}/{item.orderedQuantity}
                    </td>
                    <td className="px-3.5 py-2 tabular-nums text-[11.5px]">
                      {formatDate(item.plannedDeliveryDate)}
                      {daysOverdue > 0 && (
                        <span className="ml-1.5 text-[10.5px] font-semibold text-[#c74747]">
                          +{daysOverdue}d
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-2">
                      <Badge variant={statusBadgeVariant(effStatus)}>{effStatus}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Upcoming Delivery Batches */}
        <Card className="lg:col-span-5">
          <CardHeader
            title="Upcoming Delivery Milestones"
            subtitle="Readiness across export delivery batches"
            action={
              <Link href="/delivery" className="text-[11px] font-medium text-[#1d3553] hover:underline">
                Manage Batches
              </Link>
            }
          />
          <div className="divide-y divide-[#eef2f6]">
            {upcomingBatches.map((batch) => {
              const readyCount = batch.vehicleIds.filter((vid) => {
                const v = dataset.vehicles.find((x) => x.id === vid);
                return (
                  v &&
                  (v.productionStatus === "Ready for Delivery" ||
                    v.productionStatus === "Delivered")
                );
              }).length;
              const pct =
                batch.vehicleIds.length > 0
                  ? Math.round((readyCount / batch.vehicleIds.length) * 100)
                  : 0;
              return (
                <div key={batch.id} className="px-4 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[12.5px] font-semibold text-[#172435]">
                        {batch.name}
                      </div>
                      <div className="text-[11px] text-[#64748b]">
                        Target: {formatDate(batch.plannedDeliveryDate)} · {batch.vehicleIds.length}{" "}
                        vehicles
                      </div>
                    </div>
                    <Badge variant={statusBadgeVariant(batch.status)}>{batch.status}</Badge>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <ProgressBar
                      value={pct}
                      tone={batch.status === "Delayed" ? "danger" : pct === 100 ? "success" : "navy"}
                    />
                    <span className="text-[11px] font-medium tabular-nums text-[#64748b] w-14 text-right">
                      {readyCount}/{batch.vehicleIds.length} ready
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Open Actions & Activity Feed */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader
            title="Open Operational Actions"
            subtitle="Auto-derived from blocked vehicles, quality findings, and overdue orders"
          />
          <div className="divide-y divide-[#eef2f6]">
            {openActions.length === 0 ? (
              <div className="px-4 py-6 text-center text-[12px] text-[#64748b]">
                No critical open actions.
              </div>
            ) : (
              openActions.map((act) => (
                <Link
                  key={act.id}
                  href={act.href}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[12px] font-medium text-[#172435]">
                      {act.title}
                    </div>
                    <div className="text-[10.5px] text-[#64748b]">{act.category}</div>
                  </div>
                  <Badge variant={statusBadgeVariant(act.severity)}>{act.severity}</Badge>
                </Link>
              ))
            )}
          </div>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader
            title="Recent Operational Activity"
            subtitle="Audit trail of updates (Europe/Istanbul time)"
          />
          <div className="divide-y divide-[#eef2f6]">
            {dataset.activityLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="px-4 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Badge variant="navy">{log.entityId}</Badge>
                    <span className="truncate text-[12px] text-[#172435]">
                      {log.summary}
                    </span>
                  </div>
                  <span className="shrink-0 text-[10.5px] text-[#64748b]">
                    {formatDateTimeIstanbul(log.createdAt)}
                  </span>
                </div>
                <div className="mt-0.5 text-[10.5px] text-[#64748b]">
                  {log.actorName} · {log.action}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
