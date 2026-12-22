"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Bell,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  LayoutDashboard,
  Menu,
  Package,
  Search,
  Settings,
  ShieldAlert,
  Truck,
  UserCircle2,
  X,
} from "lucide-react";
import { useAppStore } from "@/components/providers/app-store";
import { UI_STRINGS } from "@/lib/i18n";
import { cn, formatDateTimeIstanbul } from "@/lib/utils";
import { USER_ROLES, type UserRole } from "@/types/domain";
import { Badge } from "@/components/ui/primitives";

const NAV_ITEMS = [
  { href: "/", label: UI_STRINGS.en.nav.overview, icon: LayoutDashboard },
  { href: "/vehicles", label: UI_STRINGS.en.nav.vehicles, icon: Truck },
  { href: "/procurement", label: UI_STRINGS.en.nav.procurement, icon: Package },
  { href: "/quality", label: UI_STRINGS.en.nav.quality, icon: ClipboardCheck },
  { href: "/delivery", label: UI_STRINGS.en.nav.delivery, icon: Activity },
  { href: "/simulator", label: UI_STRINGS.en.nav.simulator, icon: ShieldAlert },
  { href: "/settings", label: UI_STRINGS.en.nav.settings, icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    dataset,
    kpis,
    activeRole,
    setActiveRole,
    globalSearch,
    setGlobalSearch,
    toasts,
    dismissToast,
  } = useAppStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const alertCount =
    kpis.delayedProcurementItems + kpis.openQualityIssues + kpis.blockedVehicles;

  return (
    <div className="flex min-h-screen w-full bg-[#f5f7fa] text-[#172435]">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#14243a]/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col bg-[#14243a] text-slate-200 transition-all duration-200 lg:sticky lg:top-0 lg:h-screen",
          collapsed ? "lg:w-[68px]" : "lg:w-[238px]",
          mobileOpen ? "translate-x-0 w-[240px]" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Brand */}
        <div className="flex h-14 items-center justify-between border-b border-white/10 px-3.5">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[#d69b31] text-[#14243a] font-bold text-[12px] tracking-tight">
              EDC
            </div>
            {!collapsed && (
              <div className="min-w-0 leading-tight">
                <div className="truncate text-[12px] font-bold tracking-wide text-white">
                  EXPORT DELIVERY
                </div>
                <div className="truncate text-[10px] text-slate-400">
                  Order-to-Delivery Control
                </div>
              </div>
            )}
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded px-2.5 py-2 text-[12.5px] font-medium transition-colors",
                  active
                    ? "bg-[#1d3553] text-white shadow-sm ring-1 ring-white/10"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                )}
                title={collapsed ? item.label : undefined}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-[#d69b31]" : "text-slate-400"
                  )}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && item.href === "/procurement" && kpis.delayedProcurementItems > 0 && (
                  <span className="ml-auto rounded bg-[#c74747] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {kpis.delayedProcurementItems}
                  </span>
                )}
                {!collapsed && item.href === "/quality" && kpis.openQualityIssues > 0 && (
                  <span className="ml-auto rounded bg-[#d69b31] px-1.5 py-0.5 text-[10px] font-semibold text-[#14243a]">
                    {kpis.openQualityIssues}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Collapse Button & Footer */}
        <div className="border-t border-white/10 p-2.5">
          {!collapsed && (
            <div className="mb-2 rounded bg-white/5 p-2 text-[10px] leading-relaxed text-slate-400">
              <div className="font-semibold text-slate-200">PoC Notice</div>
              Independent demo inspired by public reference data. Not endorsed by Katmerciler.
            </div>
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden w-full items-center justify-center gap-1.5 rounded border border-white/10 py-1.5 text-[11px] text-slate-300 hover:bg-white/5 hover:text-white lg:flex cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <>
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Demo Classification Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1d3553] px-4 py-1 text-[10.5px] font-medium text-slate-100">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-3 w-3 text-[#d69b31]" />
            <span className="tracking-wide">{UI_STRINGS.en.demoBanner}</span>
          </div>
          <span className="hidden text-slate-300 sm:inline">
            Reference Date: {dataset.referenceDate} · TZ: Europe/Istanbul
          </span>
        </div>

        {/* Header */}
        <header className="sticky top-0 z-30 flex h-13 items-center justify-between gap-3 border-b border-[#dce3ea] bg-white px-4">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded p-1.5 text-[#172435] hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Project Selector */}
            <div className="hidden md:flex items-center gap-2 rounded border border-[#dce3ea] bg-[#f5f7fa] px-2.5 py-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748b]">
                Project
              </span>
              <span className="truncate text-[12px] font-semibold text-[#14243a] max-w-[240px]">
                {dataset.project.code} · Peru TOMA (Demo)
              </span>
            </div>

            {/* Global Search */}
            <div className="relative flex-1 min-w-[140px] max-w-[280px]">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search PNP-001, supplier, item..."
                className="h-8 w-full rounded border border-[#dce3ea] bg-[#f5f7fa] pl-8 pr-3 text-[12px] text-[#172435] placeholder:text-[#64748b] focus:border-[#1d3553] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Role Selector */}
            <select
              value={activeRole}
              onChange={(e) => setActiveRole(e.target.value as UserRole)}
              className="hidden sm:block h-8 rounded border border-[#dce3ea] bg-white px-2 text-[11.5px] font-medium text-[#172435] focus:border-[#1d3553] focus:outline-none"
              aria-label="Demo Role View"
            >
              {USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative flex h-8 w-8 items-center justify-center rounded border border-[#dce3ea] bg-white text-[#172435] hover:bg-slate-50 cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {alertCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#c74747] px-1 text-[9.5px] font-bold text-white">
                    {alertCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-md border border-[#dce3ea] bg-white shadow-lg z-50">
                  <div className="flex items-center justify-between border-b border-[#dce3ea] px-3 py-2">
                    <span className="text-[12px] font-semibold text-[#14243a]">
                      Operational Alerts
                    </span>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] text-[#64748b] hover:text-[#172435] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#eef2f6]">
                    {dataset.activityLogs.slice(0, 6).map((log) => (
                      <div key={log.id} className="px-3 py-2 text-[11.5px]">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="navy">{log.entityType}</Badge>
                          <span className="text-[10px] text-[#64748b]">
                            {formatDateTimeIstanbul(log.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-[#172435] leading-snug">{log.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Demo Profile */}
            <div className="hidden lg:flex items-center gap-2 border-l border-[#dce3ea] pl-2.5">
              <UserCircle2 className="h-5 w-5 text-[#1d3553]" />
              <div className="leading-tight">
                <div className="text-[11.5px] font-semibold text-[#172435]">
                  Demo Operator
                </div>
                <div className="text-[10px] text-[#64748b]">{activeRole}</div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 p-4 md:p-5">{children}</main>
      </div>

      {/* Toast Stack */}
      <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex items-start justify-between gap-3 rounded-md border bg-white px-3.5 py-2.5 shadow-lg",
              t.variant === "success" && "border-[#16845b]/40",
              t.variant === "error" && "border-[#c74747]/50",
              t.variant === "warning" && "border-[#d69b31]/50",
              t.variant === "info" && "border-[#1d3553]/30"
            )}
          >
            <div>
              <div className="text-[12px] font-semibold text-[#172435]">{t.title}</div>
              {t.description && (
                <div className="mt-0.5 text-[11px] text-[#64748b]">{t.description}</div>
              )}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="text-[#64748b] hover:text-[#172435] cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
