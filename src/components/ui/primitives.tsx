import React from "react";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";

export function Badge({
  children,
  variant = "neutral",
  className,
}: {
  children: React.ReactNode;
  variant?: "neutral" | "navy" | "success" | "warning" | "danger" | "info";
  className?: string;
}) {
  const styles = {
    neutral: "bg-slate-100 text-slate-700 border-slate-200",
    navy: "bg-[#14243a]/10 text-[#14243a] border-[#14243a]/20",
    success: "bg-[#16845b]/10 text-[#126948] border-[#16845b]/25",
    warning: "bg-[#d69b31]/15 text-[#8a6010] border-[#d69b31]/30",
    danger: "bg-[#c74747]/10 text-[#a53333] border-[#c74747]/25",
    info: "bg-sky-50 text-sky-800 border-sky-200",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function statusBadgeVariant(
  status: string
): "neutral" | "navy" | "success" | "warning" | "danger" | "info" {
  switch (status) {
    case "Delivered":
    case "Ready for Delivery":
    case "Ready":
    case "Passed":
    case "Completed":
    case "Preferred":
    case "Low":
      return "success";
    case "Blocked":
    case "Failed":
    case "Delayed":
    case "Critical":
    case "At Risk":
      return "danger";
    case "Quality Control":
    case "Requires Review":
    case "Partially Delivered":
    case "Partially Ready":
    case "High":
    case "Watch":
    case "Medium":
      return "warning";
    case "Integration":
    case "Production":
    case "In Transit":
    case "In Progress":
    case "Preparing":
    case "Ordered":
      return "info";
    case "Engineering":
    case "Procurement":
    case "Standard":
      return "navy";
    default:
      return "neutral";
  }
}

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-md border border-[#dce3ea] bg-white shadow-[0_1px_2px_rgba(20,36,58,0.04)]",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 border-b border-[#dce3ea] px-4 py-3",
        className
      )}
    >
      <div className="min-w-0">
        <h3 className="truncate text-[13px] font-semibold text-[#172435]">{title}</h3>
        {subtitle && (
          <p className="mt-0.5 truncate text-[11px] text-[#64748b]">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost";
  size?: "sm" | "md";
}) {
  const variants = {
    primary: "bg-[#14243a] text-white hover:bg-[#1d3553] border-transparent",
    secondary: "bg-[#1d3553] text-white hover:bg-[#274469] border-transparent",
    outline: "bg-white text-[#172435] border-[#dce3ea] hover:bg-slate-50",
    danger: "bg-[#c74747] text-white hover:bg-[#ad3a3a] border-transparent",
    ghost: "bg-transparent text-[#64748b] hover:bg-slate-100 hover:text-[#172435] border-transparent",
  };
  const sizes = {
    sm: "h-7 px-2.5 text-[11px]",
    md: "h-8 px-3 text-[12px]",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded border font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function ProgressBar({
  value,
  tone = "navy",
  className,
}: {
  value: number;
  tone?: "navy" | "success" | "warning" | "danger";
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const colors = {
    navy: "bg-[#1d3553]",
    success: "bg-[#16845b]",
    warning: "bg-[#d69b31]",
    danger: "bg-[#c74747]",
  };
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-slate-200", className)}>
      <div
        className={cn("h-full transition-all duration-300", colors[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14243a]/50 p-4 backdrop-blur-[1px]">
      <div
        className={cn(
          "w-full rounded-md border border-[#dce3ea] bg-white shadow-xl max-h-[90vh] flex flex-col",
          maxWidth
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#dce3ea] px-4 py-3">
          <div>
            <h2 className="text-[14px] font-semibold text-[#172435]">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-[11px] text-[#64748b]">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded p-1 text-[#64748b] hover:bg-slate-100 hover:text-[#172435] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-4 py-3">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="mb-3 rounded-full bg-slate-100 p-3 text-[#64748b]">
        <Icon className="h-5 w-5" />
      </div>
      <h4 className="text-[13px] font-semibold text-[#172435]">{title}</h4>
      <p className="mt-1 max-w-sm text-[12px] text-[#64748b]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[18px] font-semibold tracking-tight text-[#14243a]">
          {title}
        </h1>
        <p className="mt-0.5 text-[12px] text-[#64748b]">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
