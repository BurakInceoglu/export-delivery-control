// Structured dictionary so Turkish ("tr") localization can be added cleanly later.
export type SupportedLocale = "en";

export const UI_STRINGS = {
  en: {
    appName: "EXPORT DELIVERY CONTROL",
    appSubtitle: "Order-to-Delivery Assurance Platform",
    demoBanner: "DEMO DATA — PUBLIC REFERENCE & SIMULATED OPERATIONS",
    demoDisclaimer:
      "Independent PoC inspired by publicly disclosed project parameters. Not developed, endorsed, or operated by Katmerciler.",
    nav: {
      overview: "Overview",
      vehicles: "Vehicles",
      procurement: "Procurement",
      quality: "Quality & Acceptance",
      delivery: "Delivery Management",
      simulator: "Risk Simulator",
      settings: "Settings",
    },
    kpi: {
      totalVehicles: "Total Vehicles",
      inProduction: "In Production",
      completed: "Completed",
      readyForDelivery: "Ready for Delivery",
      delayedVehicles: "Delayed Vehicles",
      criticalProcurement: "Critical Procurement",
      openQualityIssues: "Open Quality Issues",
      overallProgress: "Overall Progress",
    },
  },
} as const;
