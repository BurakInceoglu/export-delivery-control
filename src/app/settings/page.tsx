"use client";

import React, { useState } from "react";
import { Database, RotateCcw, ShieldCheck, UserCog } from "lucide-react";
import { useAppStore } from "@/components/providers/app-store";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Modal,
  SectionHeader,
} from "@/components/ui/primitives";
import { getAppModeInfo } from "@/lib/data/repository";
import { formatCurrencyUSD } from "@/lib/utils";
import { USER_ROLES, type UserRole } from "@/types/domain";

export default function SettingsPage() {
  const { dataset, activeRole, setActiveRole, resetDemoData } = useAppStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const modeInfo = getAppModeInfo();

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Settings & Governance"
        description="Environment mode, data classification transparency, role preview architecture, and demo reset controls."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Runtime Mode */}
        <Card>
          <CardHeader
            title="Data Layer & Runtime Mode"
            subtitle="Repository abstraction separates demo storage from Supabase PostgreSQL"
          />
          <div className="space-y-3 p-4 text-[12px]">
            <div className="flex items-center justify-between rounded border border-[#dce3ea] bg-[#f5f7fa] p-3">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-[#1d3553]" />
                <span className="font-medium text-[#172435]">Active Persistence</span>
              </div>
              <Badge variant={modeInfo.mode === "demo" ? "warning" : "success"}>
                {modeInfo.label}
              </Badge>
            </div>
            <p className="text-[11.5px] leading-relaxed text-[#64748b]">
              When <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> are configured in <code>.env.local</code>,
              the platform can connect to the PostgreSQL schema located in{" "}
              <code>supabase/migrations/0001_initial_schema.sql</code>. No secrets are stored in
              client code.
            </p>
            <div className="pt-1">
              <Button variant="danger" size="sm" onClick={() => setConfirmReset(true)}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo Data to Baseline Seed
              </Button>
            </div>
          </div>
        </Card>

        {/* Role Switcher */}
        <Card>
          <CardHeader
            title="Department Role View (Demo)"
            subtitle="Architecture prepared for role-based menu and data access enforcement"
          />
          <div className="space-y-3 p-4 text-[12px]">
            <div className="flex items-center gap-2 text-[#172435]">
              <UserCog className="h-4 w-4 text-[#1d3553]" />
              <span>Current Active Perspective:</span>
              <Badge variant="navy">{activeRole}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {USER_ROLES.map((r) => (
                <button
                  key={r}
                  onClick={() => setActiveRole(r as UserRole)}
                  className={`rounded border px-3 py-2 text-left text-[11.5px] font-medium transition-colors cursor-pointer ${
                    activeRole === r
                      ? "border-[#14243a] bg-[#14243a] text-white"
                      : "border-[#dce3ea] bg-white text-[#172435] hover:bg-slate-50"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Data Classification Notice */}
      <Card>
        <CardHeader
          title="Data Classification & Public Reference Separation"
          subtitle="Strict separation between publicly disclosed reference values and simulated operational records"
        />
        <div className="grid grid-cols-1 gap-4 p-4 text-[12px] md:grid-cols-2">
          <div className="rounded border border-[#dce3ea] bg-[#f5f7fa] p-3.5">
            <div className="flex items-center gap-2 font-semibold text-[#14243a]">
              <ShieldCheck className="h-4 w-4 text-[#16845b]" />
              Public Reference Parameters
            </div>
            <ul className="mt-2 space-y-1 text-[11.5px] text-[#172435]">
              <li>Contract Value: {formatCurrencyUSD(dataset.project.contractValueUsd)}</li>
              <li>Total Vehicles: {dataset.project.totalVehicles}</li>
              <li>Configuration Split: {dataset.project.count4x4} × 4x4 / {dataset.project.count6x4} × 6x4</li>
              <li>Disclosed Duration: {dataset.project.deliveryDurationDays} calendar days</li>
              <li>Planned Delivery Year: {dataset.project.plannedDeliveryYear}</li>
            </ul>
          </div>

          <div className="rounded border border-[#d69b31]/40 bg-[#d69b31]/10 p-3.5">
            <div className="font-semibold text-[#8a6010]">
              Simulated Operational Data (PoC Only)
            </div>
            <ul className="mt-2 space-y-1 text-[11.5px] text-[#172435]">
              <li>Supplier names (Alpha–Epsilon) are fictional.</li>
              <li>Component prices, lead times, and purchase orders are simulated.</li>
              <li>Vehicle IDs (PNP-001…PNP-044), milestones, and dates are demo records.</li>
              <li>Quality results, delays, and risk simulations are synthetic.</li>
              <li>This PoC is independent and not affiliated with or endorsed by Katmerciler.</li>
            </ul>
          </div>
        </div>
      </Card>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset Demo Dataset?"
        subtitle="All local edits will be replaced with the baseline 44-vehicle seed data."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setConfirmReset(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              resetDemoData();
              setConfirmReset(false);
            }}
          >
            Confirm Reset
          </Button>
        </div>
      </Modal>
    </div>
  );
}
