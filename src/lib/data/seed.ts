import { addDays, format, parseISO } from "date-fns";
import {
  type ActivityLog,
  type ComponentItem,
  type DeliveryBatch,
  type DemoDataset,
  type ProcurementItem,
  type ProductionMilestone,
  type QualityCheck,
  type QualityCheckCategory,
  type QualityCheckStatus,
  type RiskLevel,
  STAGE_ORDER,
  type StageName,
  type StageStatus,
  type Supplier,
  type Vehicle,
  type VehicleComponentRequirement,
  type VehicleStatus,
} from "@/types/domain";
import { runSupplierDelaySimulation } from "@/lib/domain/risk-simulator";

export const SEED_VERSION = "1.0.0";
export const DEMO_REFERENCE_DATE = "2026-12-22";

function d(base: string, offsetDays: number): string {
  return format(addDays(parseISO(base), offsetDays), "yyyy-MM-dd");
}

const STAGE_DEPARTMENTS: Record<StageName, string> = {
  Engineering: "Engineering & Configuration",
  Procurement: "Supply Chain & Procurement",
  Production: "Vehicle Manufacturing",
  Integration: "Systems Integration",
  Quality: "Quality Assurance",
  Delivery: "Export Logistics & Delivery",
};

const QUALITY_META: Array<{
  category: QualityCheckCategory;
  description: string;
  isRequired: boolean;
  department: string;
}> = [
  {
    category: "Configuration Verification",
    description: "Verify build configuration (4x4 / 6x4) against contract specification sheet.",
    isRequired: true,
    department: "Engineering & Configuration",
  },
  {
    category: "Component Verification",
    description: "Confirm serial numbers and incoming inspection records for critical sub-assemblies.",
    isRequired: true,
    department: "Quality Assurance",
  },
  {
    category: "Integration Check",
    description: "Validate electrical, pump, and CCTV subsystem integration integrity.",
    isRequired: true,
    department: "Systems Integration",
  },
  {
    category: "Functional Test",
    description: "Run operational pressure, mobility, and command console functional test suite.",
    isRequired: true,
    department: "Quality Assurance",
  },
  {
    category: "Documentation Review",
    description: "Verify compliance certificates, manuals, and export shipping dossier.",
    isRequired: true,
    department: "Export Logistics & Delivery",
  },
  {
    category: "Final Quality Approval",
    description: "Internal QA sign-off prior to customer technical acceptance.",
    isRequired: true,
    department: "Quality Assurance",
  },
  {
    category: "Delivery Acceptance",
    description: "Pre-shipment handover checklist and optional customer witness record.",
    isRequired: false,
    department: "Export Logistics & Delivery",
  },
];

export function buildDemoDataset(): DemoDataset {
  const nowIso = "2026-12-22T09:30:00.000Z";
  const projectStart = "2026-08-15";
  const projectBaselineEnd = d(projectStart, 300);

  const project = {
    id: "PRJ-PERU-TOMA-01",
    code: "EDC-2026-001",
    name: "Peru TOMA Export Program (Simulated Reference)",
    customerReference: "Public Reference Export Buyer — Fleet Delivery",
    contractValueUsd: 24399000,
    totalVehicles: 44,
    count4x4: 33,
    count6x4: 11,
    deliveryDurationDays: 300,
    plannedDeliveryYear: 2027,
    publicReferenceNote:
      "Publicly disclosed reference parameters only: USD 24,399,000 contract value, 44 total vehicles (33 × 4x4, 11 × 6x4), 300 calendar days delivery duration, planned delivery year 2027. All operational records below are simulated.",
    startDate: projectStart,
    baselineEndDate: projectBaselineEnd,
    dataClassification: "DEMO DATA — PUBLIC REFERENCE & SIMULATED OPERATIONS",
    status: "Active" as const,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const configurations = [
    {
      id: "CFG-4X4",
      projectId: project.id,
      code: "4x4" as const,
      name: "4x4 Special-Purpose Configuration (Simulated)",
      quantity: 33,
      description: "Simulated baseline operational configuration for 33 export vehicles.",
      isSimulated: true,
    },
    {
      id: "CFG-6X4",
      projectId: project.id,
      code: "6x4" as const,
      name: "6x4 Heavy-Duty Configuration (Simulated)",
      quantity: 11,
      description: "Simulated heavy-capacity configuration for 11 export vehicles.",
      isSimulated: true,
    },
  ];

  const suppliers: Supplier[] = [
    {
      id: "SUP-ALPHA",
      name: "Supplier Alpha",
      category: "Chassis & Drivetrain",
      contactReference: "alpha-ops@example-demo.local",
      performanceStatus: "Preferred",
      countryRegion: "Demo Region A",
      leadTimeReliabilityPct: 95,
      notes: "Fictional demo supplier covering chassis-related sub-assemblies.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "SUP-BETA",
      name: "Supplier Beta",
      category: "Optronics & CCTV Integration",
      contactReference: "beta-support@example-demo.local",
      performanceStatus: "At Risk",
      countryRegion: "Demo Region B",
      leadTimeReliabilityPct: 68,
      notes: "Fictional demo supplier experiencing simulated customs/lead-time slip on CCTV kits.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "SUP-GAMMA",
      name: "Supplier Gamma",
      category: "Pump & Hydraulic Systems",
      contactReference: "gamma-supply@example-demo.local",
      performanceStatus: "Watch",
      countryRegion: "Demo Region C",
      leadTimeReliabilityPct: 79,
      notes: "Fictional demo supplier for high-pressure pump modules.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "SUP-DELTA",
      name: "Supplier Delta",
      category: "Electrical & Communications",
      contactReference: "delta-eng@example-demo.local",
      performanceStatus: "Standard",
      countryRegion: "Demo Region A",
      leadTimeReliabilityPct: 88,
      notes: "Fictional demo supplier for electrical harnesses and comms consoles.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "SUP-EPSILON",
      name: "Supplier Epsilon",
      category: "Body & Structural Modules",
      contactReference: "epsilon-fab@example-demo.local",
      performanceStatus: "Preferred",
      countryRegion: "Demo Region D",
      leadTimeReliabilityPct: 93,
      notes: "Fictional demo supplier for structural body enclosures.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const components: ComponentItem[] = [
    {
      id: "CMP-CHASSIS-4X4",
      name: "Chassis Assembly Kit (4x4)",
      category: "Chassis-related components",
      criticality: "Critical",
      applicableConfiguration: "4x4",
      leadTimeDays: 60,
      unitCost: 82000,
      currency: "USD",
      stageDependency: "Production",
      notes: "Simulated structural chassis kit for 4x4 vehicles.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "CMP-CHASSIS-6X4",
      name: "Chassis Assembly Kit (6x4)",
      category: "Chassis-related components",
      criticality: "Critical",
      applicableConfiguration: "6x4",
      leadTimeDays: 75,
      unitCost: 114000,
      currency: "USD",
      stageDependency: "Production",
      notes: "Simulated heavy chassis kit for 6x4 vehicles.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "CMP-CCTV-01",
      name: "Camera / CCTV Integration Suite",
      category: "Camera / CCTV integration",
      criticality: "Critical",
      applicableConfiguration: "ALL",
      leadTimeDays: 45,
      unitCost: 18500,
      currency: "USD",
      stageDependency: "Integration",
      notes: "Simulated camera suite used in supplier delay scenario testing.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "CMP-PUMP-01",
      name: "High-Pressure Pump Module",
      category: "Pump system components",
      criticality: "Critical",
      applicableConfiguration: "ALL",
      leadTimeDays: 50,
      unitCost: 29400,
      currency: "USD",
      stageDependency: "Production",
      notes: "Simulated pump subsystem requiring factory pressure verification.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "CMP-ELEC-01",
      name: "Main Electrical Harness Pack",
      category: "Electrical equipment",
      criticality: "High",
      applicableConfiguration: "ALL",
      leadTimeDays: 30,
      unitCost: 9200,
      currency: "USD",
      stageDependency: "Integration",
      notes: "Simulated power and control wiring harness.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "CMP-BODY-01",
      name: "Protective Body Panel Set",
      category: "Body components",
      criticality: "High",
      applicableConfiguration: "ALL",
      leadTimeDays: 40,
      unitCost: 21000,
      currency: "USD",
      stageDependency: "Production",
      notes: "Simulated modular exterior body kit.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "CMP-COMM-01",
      name: "Tactical Radio & Intercom Kit",
      category: "Communication equipment",
      criticality: "High",
      applicableConfiguration: "ALL",
      leadTimeDays: 35,
      unitCost: 11800,
      currency: "USD",
      stageDependency: "Integration",
      notes: "Simulated vehicle communication package.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "CMP-HYD-01",
      name: "Hydraulic Control Valve Block",
      category: "Pump system components",
      criticality: "Medium",
      applicableConfiguration: "ALL",
      leadTimeDays: 28,
      unitCost: 6800,
      currency: "USD",
      stageDependency: "Integration",
      notes: "Simulated manifold and actuator valves.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "CMP-TANK-6X4",
      name: "Extended Capacity Tank Module",
      category: "Body components",
      criticality: "High",
      applicableConfiguration: "6x4",
      leadTimeDays: 48,
      unitCost: 26500,
      currency: "USD",
      stageDependency: "Production",
      notes: "Simulated tank assembly specific to 6x4 configuration.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "CMP-CONS-01",
      name: "Operator Control Console",
      category: "Electrical equipment",
      criticality: "Medium",
      applicableConfiguration: "ALL",
      leadTimeDays: 25,
      unitCost: 7600,
      currency: "USD",
      stageDependency: "Quality",
      notes: "Simulated cabin operator control unit.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  // 16 Procurement items (delivered, partially delivered, delayed, blocked, in transit, ordered, planned)
  const procurementItems: ProcurementItem[] = [
    {
      id: "PRC-001",
      projectId: project.id,
      supplierId: "SUP-ALPHA",
      componentId: "CMP-CHASSIS-4X4",
      orderedQuantity: 16,
      deliveredQuantity: 16,
      orderDate: "2026-08-20",
      plannedDeliveryDate: "2026-10-20",
      actualDeliveryDate: "2026-10-18",
      procurementStatus: "Delivered",
      criticality: "Critical",
      totalCost: 16 * 82000,
      currency: "USD",
      notes: "Lot 1 delivered ahead of schedule.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "PRC-002",
      projectId: project.id,
      supplierId: "SUP-ALPHA",
      componentId: "CMP-CHASSIS-4X4",
      orderedQuantity: 17,
      deliveredQuantity: 12,
      orderDate: "2026-09-10",
      plannedDeliveryDate: "2027-01-12",
      actualDeliveryDate: null,
      procurementStatus: "Partially Delivered",
      criticality: "Critical",
      totalCost: 17 * 82000,
      currency: "USD",
      notes: "Lot 2 partial arrival complete; remaining 5 units in transit.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "PRC-003",
      projectId: project.id,
      supplierId: "SUP-ALPHA",
      componentId: "CMP-CHASSIS-6X4",
      orderedQuantity: 11,
      deliveredQuantity: 6,
      orderDate: "2026-09-15",
      plannedDeliveryDate: "2027-01-25",
      actualDeliveryDate: null,
      procurementStatus: "In Transit",
      criticality: "Critical",
      totalCost: 11 * 114000,
      currency: "USD",
      notes: "6x4 chassis lot en route to assembly facility.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "PRC-004",
      projectId: project.id,
      supplierId: "SUP-BETA",
      componentId: "CMP-CCTV-01",
      orderedQuantity: 14,
      deliveredQuantity: 14,
      orderDate: "2026-08-25",
      plannedDeliveryDate: "2026-10-15",
      actualDeliveryDate: "2026-10-14",
      procurementStatus: "Delivered",
      criticality: "Critical",
      totalCost: 14 * 18500,
      currency: "USD",
      notes: "Initial CCTV kits delivered for Batch 1 vehicles.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "PRC-005",
      projectId: project.id,
      supplierId: "SUP-BETA",
      componentId: "CMP-CCTV-01",
      orderedQuantity: 16,
      deliveredQuantity: 4,
      orderDate: "2026-10-05",
      plannedDeliveryDate: "2026-12-10", // Overdue relative to 2026-12-22!
      actualDeliveryDate: null,
      procurementStatus: "Delayed",
      criticality: "Critical",
      totalCost: 16 * 18500,
      currency: "USD",
      notes: "Simulated 12-day slip due to sub-tier optical sensor backlog.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "PRC-006",
      projectId: project.id,
      supplierId: "SUP-BETA",
      componentId: "CMP-CCTV-01",
      orderedQuantity: 14,
      deliveredQuantity: 0,
      orderDate: "2026-11-15",
      plannedDeliveryDate: "2027-02-05",
      actualDeliveryDate: null,
      procurementStatus: "Ordered",
      criticality: "Critical",
      totalCost: 14 * 18500,
      currency: "USD",
      notes: "Lot 3 scheduled for late-stage vehicles.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "PRC-007",
      projectId: project.id,
      supplierId: "SUP-GAMMA",
      componentId: "CMP-PUMP-01",
      orderedQuantity: 14,
      deliveredQuantity: 14,
      orderDate: "2026-08-22",
      plannedDeliveryDate: "2026-10-25",
      actualDeliveryDate: "2026-10-25",
      procurementStatus: "Delivered",
      criticality: "Critical",
      totalCost: 14 * 29400,
      currency: "USD",
      notes: "Batch 1 pump modules passed incoming inspection.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "PRC-008",
      projectId: project.id,
      supplierId: "SUP-GAMMA",
      componentId: "CMP-PUMP-01",
      orderedQuantity: 18,
      deliveredQuantity: 10,
      orderDate: "2026-10-01",
      plannedDeliveryDate: "2026-12-14", // Overdue!
      actualDeliveryDate: null,
      procurementStatus: "Delayed",
      criticality: "Critical",
      totalCost: 18 * 29400,
      currency: "USD",
      notes: "8 pump modules pending pressure bench sign-off at supplier.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "PRC-009",
      projectId: project.id,
      supplierId: "SUP-GAMMA",
      componentId: "CMP-PUMP-01",
      orderedQuantity: 12,
      deliveredQuantity: 0,
      orderDate: "2026-11-20",
      plannedDeliveryDate: "2027-02-18",
      actualDeliveryDate: null,
      procurementStatus: "Ordered",
      criticality: "Critical",
      totalCost: 12 * 29400,
      currency: "USD",
      notes: "Final production lot for Q1 2027 builds.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "PRC-010",
      projectId: project.id,
      supplierId: "SUP-DELTA",
      componentId: "CMP-ELEC-01",
      orderedQuantity: 22,
      deliveredQuantity: 22,
      orderDate: "2026-09-01",
      plannedDeliveryDate: "2026-10-28",
      actualDeliveryDate: "2026-10-27",
      procurementStatus: "Delivered",
      criticality: "High",
      totalCost: 22 * 9200,
      currency: "USD",
      notes: "Delivered complete for first half of fleet.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "PRC-011",
      projectId: project.id,
      supplierId: "SUP-DELTA",
      componentId: "CMP-ELEC-01",
      orderedQuantity: 22,
      deliveredQuantity: 6,
      orderDate: "2026-11-05",
      plannedDeliveryDate: "2027-01-18",
      actualDeliveryDate: null,
      procurementStatus: "Partially Delivered",
      criticality: "High",
      totalCost: 22 * 9200,
      currency: "USD",
      notes: "Remainder scheduled on weekly freight.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "PRC-012",
      projectId: project.id,
      supplierId: "SUP-DELTA",
      componentId: "CMP-COMM-01",
      orderedQuantity: 44,
      deliveredQuantity: 14,
      orderDate: "2026-10-12",
      plannedDeliveryDate: "2026-12-18", // Slightly overdue!
      actualDeliveryDate: null,
      procurementStatus: "Blocked",
      criticality: "High",
      totalCost: 44 * 11800,
      currency: "USD",
      notes: "Pending export compliance paperwork confirmation.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "PRC-013",
      projectId: project.id,
      supplierId: "SUP-EPSILON",
      componentId: "CMP-BODY-01",
      orderedQuantity: 24,
      deliveredQuantity: 24,
      orderDate: "2026-08-28",
      plannedDeliveryDate: "2026-10-30",
      actualDeliveryDate: "2026-10-29",
      procurementStatus: "Delivered",
      criticality: "High",
      totalCost: 24 * 21000,
      currency: "USD",
      notes: "Delivered ahead of schedule.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "PRC-014",
      projectId: project.id,
      supplierId: "SUP-EPSILON",
      componentId: "CMP-BODY-01",
      orderedQuantity: 20,
      deliveredQuantity: 0,
      orderDate: "2026-11-10",
      plannedDeliveryDate: "2027-01-20",
      actualDeliveryDate: null,
      procurementStatus: "In Transit",
      criticality: "High",
      totalCost: 20 * 21000,
      currency: "USD",
      notes: "Shipment cleared fabrication.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "PRC-015",
      projectId: project.id,
      supplierId: "SUP-GAMMA",
      componentId: "CMP-HYD-01",
      orderedQuantity: 44,
      deliveredQuantity: 18,
      orderDate: "2026-10-08",
      plannedDeliveryDate: "2027-01-09",
      actualDeliveryDate: null,
      procurementStatus: "Partially Delivered",
      criticality: "Medium",
      totalCost: 44 * 6800,
      currency: "USD",
      notes: "Steady bi-weekly deliveries.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "PRC-016",
      projectId: project.id,
      supplierId: "SUP-EPSILON",
      componentId: "CMP-TANK-6X4",
      orderedQuantity: 11,
      deliveredQuantity: 2,
      orderDate: "2026-10-20",
      plannedDeliveryDate: "2027-01-28",
      actualDeliveryDate: null,
      procurementStatus: "Ordered",
      criticality: "High",
      totalCost: 11 * 26500,
      currency: "USD",
      notes: "Dedicated 6x4 extended capacity tank lot.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "PRC-017",
      projectId: project.id,
      supplierId: "SUP-DELTA",
      componentId: "CMP-CONS-01",
      orderedQuantity: 44,
      deliveredQuantity: 14,
      orderDate: "2026-09-25",
      plannedDeliveryDate: "2027-01-15",
      actualDeliveryDate: null,
      procurementStatus: "Planned",
      criticality: "Medium",
      totalCost: 44 * 7600,
      currency: "USD",
      notes: "Remaining 30 consoles queued for final integration.",
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const vehicles: Vehicle[] = [];
  const vehicleComponentRequirements: VehicleComponentRequirement[] = [];
  const productionMilestones: ProductionMilestone[] = [];
  const qualityChecks: QualityCheck[] = [];

  for (let i = 1; i <= 44; i++) {
    const numStr = String(i).padStart(3, "0");
    const vehicleId = `PNP-${numStr}`;
    const is6x4 = i > 33;
    const configCode = is6x4 ? "6x4" : "4x4";
    const configId = is6x4 ? "CFG-6X4" : "CFG-4X4";

    // Deterministic lifecycle distribution across 44 vehicles
    let status: VehicleStatus = "Planned";
    let progress = 10;
    let currentStage: StageName = "Engineering";
    let documentsComplete = false;
    let hasCriticalBlocker = false;
    let riskLevel: RiskLevel = "Low";
    let notes = "Simulated operational vehicle record.";

    if (i <= 4) {
      status = "Delivered";
      progress = 100;
      currentStage = "Delivery";
      documentsComplete = true;
      notes = "Simulated Batch 1 handover completed.";
    } else if (i <= 8) {
      status = "Ready for Delivery";
      progress = 100;
      currentStage = "Delivery";
      documentsComplete = true;
      notes = "All mandatory checks passed; staged for export shipment.";
    } else if (i <= 14) {
      status = "Quality Control";
      progress = i === 11 ? 84 : 88;
      currentStage = "Quality";
      documentsComplete = i === 9 || i === 10;
      riskLevel = i === 11 ? "High" : i === 13 ? "Medium" : "Low";
      if (i === 11) {
        notes = "Failed Functional Test — pressure seal re-check requested.";
      } else if (i === 13) {
        notes = "Documentation Review flagged for minor revision.";
      }
    } else if (i <= 22) {
      status = "Integration";
      progress = 68;
      currentStage = "Integration";
      riskLevel = i >= 15 && i <= 19 ? "High" : "Medium";
      notes =
        i >= 15 && i <= 19
          ? "Exposed to Supplier Beta CCTV kit delivery delay."
          : "Subsystem integration progressing on schedule.";
    } else if (i <= 32) {
      status = i === 31 ? "Blocked" : "Production";
      progress = i === 31 ? 45 : 52;
      currentStage = "Production";
      hasCriticalBlocker = i === 31;
      riskLevel = i === 31 ? "Critical" : i >= 26 && i <= 30 ? "Medium" : "Low";
      notes =
        i === 31
          ? "Blocked pending Supplier Gamma high-pressure pump replacement unit."
          : "Main assembly line operations underway.";
    } else if (i <= 36) {
      status = "Procurement";
      progress = 30;
      currentStage = "Procurement";
      riskLevel = "Medium";
      notes = "Awaiting 6x4 chassis and tank assembly deliveries.";
    } else if (i <= 40) {
      status = "Engineering";
      progress = 18;
      currentStage = "Engineering";
      riskLevel = "Low";
      notes = "Configuration sign-off and build sheet preparation.";
    } else {
      status = "Planned";
      progress = 5;
      currentStage = "Engineering";
      riskLevel = "Low";
      notes = "Scheduled for final delivery batch slot.";
    }

    const batchOffset = Math.floor((i - 1) / 11) * 48;
    const plannedStartDate = d(projectStart, batchOffset + ((i - 1) % 11) * 3);
    const plannedCompletionDate = d(plannedStartDate, is6x4 ? 115 : 105);
    const actualStartDate =
      status === "Planned" ? null : d(plannedStartDate, i % 4 === 0 ? 2 : 0);
    const actualCompletionDate =
      status === "Delivered" ? d(plannedCompletionDate, -2) : null;

    // Assign procurement items consistent with lifecycle
    const chassisProcId = is6x4 ? "PRC-003" : i <= 16 ? "PRC-001" : "PRC-002";
    const cctvProcId = i <= 14 ? "PRC-004" : i <= 30 ? "PRC-005" : "PRC-006";
    const pumpProcId = i <= 14 ? "PRC-007" : i <= 32 ? "PRC-008" : "PRC-009";
    const elecProcId = i <= 22 ? "PRC-010" : "PRC-011";
    const bodyProcId = i <= 24 ? "PRC-013" : "PRC-014";
    const commProcId = i <= 14 ? "PRC-004" : "PRC-012"; // Batch 1 uses delivered status logically
    const reqList: Array<{ comp: string; proc: string }> = [
      { comp: is6x4 ? "CMP-CHASSIS-6X4" : "CMP-CHASSIS-4X4", proc: chassisProcId },
      { comp: "CMP-CCTV-01", proc: cctvProcId },
      { comp: "CMP-PUMP-01", proc: pumpProcId },
      { comp: "CMP-ELEC-01", proc: elecProcId },
      { comp: "CMP-BODY-01", proc: bodyProcId },
      { comp: "CMP-HYD-01", proc: "PRC-015" },
      { comp: "CMP-CONS-01", proc: "PRC-017" },
    ];
    if (is6x4) {
      reqList.push({ comp: "CMP-TANK-6X4", proc: "PRC-016" });
    }
    if (i > 14) {
      reqList.push({ comp: "CMP-COMM-01", proc: commProcId });
    }

    // Ensure Delivered / Ready vehicles have 100% delivered mandatory requirements
    // For i <= 8, ensure linked procurement items are actually delivered
    const filteredReqs =
      i <= 8
        ? [
            { comp: "CMP-CHASSIS-4X4", proc: "PRC-001" },
            { comp: "CMP-CCTV-01", proc: "PRC-004" },
            { comp: "CMP-PUMP-01", proc: "PRC-007" },
            { comp: "CMP-ELEC-01", proc: "PRC-010" },
            { comp: "CMP-BODY-01", proc: "PRC-013" },
          ]
        : reqList;

    for (const r of filteredReqs) {
      const pItem = procurementItems.find((p) => p.id === r.proc)!;
      vehicleComponentRequirements.push({
        id: `VCR-${vehicleId}-${r.comp}`,
        vehicleId,
        componentId: r.comp,
        procurementItemId: r.proc,
        requiredQuantity: 1,
        isMandatory: true,
        allocationStatus:
          pItem.procurementStatus === "Delivered"
            ? "Delivered"
            : pItem.procurementStatus === "Delayed" || pItem.procurementStatus === "Blocked"
              ? "Shortage"
              : "Allocated",
      });
    }

    // Build 6 stage milestones per vehicle
    const stageOffsets = [0, 14, 34, 62, 82, 100];
    const currentIdx = STAGE_ORDER.indexOf(currentStage);

    STAGE_ORDER.forEach((stage, idx) => {
      const planned = d(plannedStartDate, stageOffsets[idx]);
      let mStatus: StageStatus = "Not Started";
      let actualDate: string | null = null;
      let mNote = "";

      if (status === "Delivered") {
        mStatus = "Completed";
        actualDate = d(planned, -1);
      } else if (status === "Ready for Delivery") {
        if (idx < 5) {
          mStatus = "Completed";
          actualDate = d(planned, 0);
        } else {
          mStatus = "In Progress";
          mNote = "Staged for export carrier pickup.";
        }
      } else if (status === "Blocked" && stage === "Production") {
        mStatus = "Blocked";
        mNote = "Paused awaiting Supplier Gamma pump module.";
      } else if (status === "Planned") {
        mStatus = "Not Started";
      } else if (idx < currentIdx) {
        mStatus = "Completed";
        actualDate = d(planned, i % 5 === 0 ? 3 : 0);
      } else if (idx === currentIdx) {
        const isDelayed = (i === 16 || i === 18 || i === 27) && stage !== "Engineering";
        mStatus = isDelayed ? "Delayed" : "In Progress";
        mNote = isDelayed ? "Behind baseline plan; mitigation review active." : "Active stage.";
      } else {
        mStatus = "Not Started";
      }

      productionMilestones.push({
        id: `MS-${vehicleId}-${stage}`,
        vehicleId,
        stage,
        stageOrder: idx + 1,
        plannedDate: planned,
        actualDate,
        status: mStatus,
        responsibleDepartment: STAGE_DEPARTMENTS[stage],
        isMandatory: stage !== "Delivery",
        notes: mNote,
        updatedAt: nowIso,
      });
    });

    // Build 7 quality checks per vehicle
    QUALITY_META.forEach((qm, qIdx) => {
      let qStatus: QualityCheckStatus = "Not Started";
      let completionDate: string | null = null;
      let evidenceRef: string | null = null;
      let failureReason: string | null = null;
      let qNotes = "";

      if (status === "Delivered") {
        qStatus = "Passed";
        completionDate = d(plannedCompletionDate, -4);
        evidenceRef = `QA-EV-${vehicleId}-${qIdx + 1}`;
      } else if (status === "Ready for Delivery") {
        qStatus = qm.isRequired ? "Passed" : "In Progress";
        completionDate = qm.isRequired ? d(DEMO_REFERENCE_DATE, -5 + qIdx) : null;
        evidenceRef = qm.isRequired ? `QA-EV-${vehicleId}-${qIdx + 1}` : null;
      } else if (status === "Quality Control") {
        if (i === 11 && qm.category === "Functional Test") {
          qStatus = "Failed";
          failureReason = "Pressure drop exceeded simulated tolerance threshold during bench run.";
          qNotes = "Corrective maintenance ticket opened.";
        } else if (i === 13 && qm.category === "Documentation Review") {
          qStatus = "Requires Review";
          qNotes = "Updated wiring revision sheet awaiting QA confirmation.";
        } else if (qIdx < 3) {
          qStatus = "Passed";
          completionDate = d(DEMO_REFERENCE_DATE, -3);
          evidenceRef = `QA-EV-${vehicleId}-${qIdx + 1}`;
        } else if (qIdx === 3) {
          qStatus = "In Progress";
        }
      } else if (status === "Integration" && qIdx <= 1) {
        qStatus = "Passed";
        completionDate = d(DEMO_REFERENCE_DATE, -8);
        evidenceRef = `QA-EV-${vehicleId}-${qIdx + 1}`;
      } else if (status === "Production" && qIdx === 0) {
        qStatus = "In Progress";
      }

      qualityChecks.push({
        id: `QC-${vehicleId}-${qIdx + 1}`,
        vehicleId,
        checkCategory: qm.category,
        description: qm.description,
        isRequired: qm.isRequired,
        status: qStatus,
        responsibleDepartment: qm.department,
        plannedDate: d(plannedCompletionDate, -10 + qIdx),
        completionDate,
        evidenceReference: evidenceRef,
        failureReason,
        notes: qNotes,
        updatedAt: nowIso,
      });
    });

    // Aggregate procurement & quality status for vehicle summary
    const vChecks = qualityChecks.filter((q) => q.vehicleId === vehicleId);
    const qualityStatus: QualityCheckStatus = vChecks.some((c) => c.status === "Failed")
      ? "Failed"
      : vChecks.some((c) => c.status === "Requires Review")
        ? "Requires Review"
        : vChecks.filter((c) => c.isRequired).every((c) => c.status === "Passed")
          ? "Passed"
          : vChecks.some((c) => c.status === "In Progress" || c.status === "Passed")
            ? "In Progress"
            : "Not Started";

    const vProcIds = filteredReqs.map((r) => r.proc);
    const vProcs = procurementItems.filter((p) => vProcIds.includes(p.id));
    const procurementStatus = vProcs.every((p) => p.procurementStatus === "Delivered")
      ? "Delivered"
      : vProcs.some((p) => p.procurementStatus === "Blocked")
        ? "Blocked"
        : vProcs.some((p) => p.procurementStatus === "Delayed")
          ? "Delayed"
          : vProcs.some((p) => p.procurementStatus === "Partially Delivered")
            ? "Partially Delivered"
            : vProcs.some((p) => p.procurementStatus === "In Transit")
              ? "In Transit"
              : "Ordered";

    vehicles.push({
      id: vehicleId,
      projectId: project.id,
      configurationId: configId,
      configurationType: configCode,
      serialNumber: `DEMO-${configCode.toUpperCase()}-2026-${numStr}`,
      productionStatus: status,
      productionProgress: progress,
      plannedStartDate,
      plannedCompletionDate,
      actualStartDate,
      actualCompletionDate,
      responsibleDepartment: STAGE_DEPARTMENTS[currentStage],
      currentStage,
      procurementStatus,
      qualityStatus,
      deliveryReadiness: status === "Ready for Delivery" || status === "Delivered",
      riskLevel,
      documentsComplete,
      hasCriticalBlocker,
      notes,
      isSimulated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  // 4 Delivery Batches covering all 44 vehicles
  const deliveryBatches: DeliveryBatch[] = [
    {
      id: "BAT-01",
      projectId: project.id,
      name: "Batch 01 — Initial Handover",
      batchNumber: 1,
      plannedDeliveryDate: "2027-01-15",
      actualDeliveryDate: null,
      destinationReference: "Export Port Terminal A (Simulated)",
      status: "Partially Ready",
      vehicleIds: vehicles.slice(0, 11).map((v) => v.id),
      notes: "4 delivered, 4 ready for shipment, 3 completing final QA.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "BAT-02",
      projectId: project.id,
      name: "Batch 02 — Core 4x4 Lot",
      batchNumber: 2,
      plannedDeliveryDate: "2027-02-28",
      actualDeliveryDate: null,
      destinationReference: "Export Port Terminal A (Simulated)",
      status: "Delayed",
      vehicleIds: vehicles.slice(11, 22).map((v) => v.id),
      notes: "Monitoring Supplier Beta CCTV kit recovery schedule.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "BAT-03",
      projectId: project.id,
      name: "Batch 03 — Mixed Fleet Lot",
      batchNumber: 3,
      plannedDeliveryDate: "2027-04-15",
      actualDeliveryDate: null,
      destinationReference: "Export Port Terminal B (Simulated)",
      status: "Preparing",
      vehicleIds: vehicles.slice(22, 33).map((v) => v.id),
      notes: "Includes blocked unit PNP-031 pending pump replacement.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "BAT-04",
      projectId: project.id,
      name: "Batch 04 — 6x4 Heavy Fleet",
      batchNumber: 4,
      plannedDeliveryDate: "2027-06-10",
      actualDeliveryDate: null,
      destinationReference: "Export Port Terminal B (Simulated)",
      status: "Planned",
      vehicleIds: vehicles.slice(33, 44).map((v) => v.id),
      notes: "All 11 simulated 6x4 vehicles assigned.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const baseDataset: DemoDataset = {
    version: SEED_VERSION,
    referenceDate: DEMO_REFERENCE_DATE,
    project,
    configurations,
    suppliers,
    components,
    vehicles,
    procurementItems,
    vehicleComponentRequirements,
    productionMilestones,
    qualityChecks,
    deliveryBatches,
    riskScenarios: [],
    activityLogs: [],
  };

  // Pre-seed 2 deterministic Risk Scenarios computed directly from the engine
  const scn1 = runSupplierDelaySimulation(baseDataset, {
    supplierId: "SUP-BETA",
    componentId: "CMP-CCTV-01",
    delayDays: 15,
    scenarioName: "CCTV Supplier Delay (+15 Days)",
  });
  scn1.id = "SCN-SEED-001";

  const scn2 = runSupplierDelaySimulation(baseDataset, {
    supplierId: "SUP-GAMMA",
    componentId: "CMP-PUMP-01",
    delayDays: 30,
    scenarioName: "Pump Module Slip (+30 Days)",
  });
  scn2.id = "SCN-SEED-002";

  const activityLogs: ActivityLog[] = [
    {
      id: "ACT-001",
      projectId: project.id,
      entityType: "QualityCheck",
      entityId: "PNP-011",
      action: "STATUS_CHANGED",
      summary: "Functional Test marked Failed on PNP-011",
      details: "Pressure drop exceeded simulated tolerance threshold.",
      actorName: "QA Lead (Demo)",
      actorRole: "Quality Engineer",
      createdAt: "2026-12-22T08:45:00.000Z",
    },
    {
      id: "ACT-002",
      projectId: project.id,
      entityType: "Procurement",
      entityId: "PRC-005",
      action: "DELAY_FLAGGED",
      summary: "Supplier Beta CCTV Integration Lot 2 flagged Delayed (12 days overdue)",
      actorName: "System Monitor",
      actorRole: "Procurement Specialist",
      createdAt: "2026-12-21T16:20:00.000Z",
    },
    {
      id: "ACT-003",
      projectId: project.id,
      entityType: "Vehicle",
      entityId: "PNP-031",
      action: "BLOCKED",
      summary: "PNP-031 moved to Blocked status pending pump replacement",
      actorName: "Assembly Lead (Demo)",
      actorRole: "Production Planner",
      createdAt: "2026-12-21T11:10:00.000Z",
    },
    {
      id: "ACT-004",
      projectId: project.id,
      entityType: "RiskScenario",
      entityId: scn1.id,
      action: "SCENARIO_SAVED",
      summary: `Saved risk scenario: ${scn1.name} (${scn1.affectedVehicleCount} vehicles impacted)`,
      actorName: "Program Manager (Demo)",
      actorRole: "Project Manager",
      createdAt: "2026-12-20T14:05:00.000Z",
    },
    {
      id: "ACT-005",
      projectId: project.id,
      entityType: "DeliveryBatch",
      entityId: "BAT-01",
      action: "VEHICLE_STAGED",
      summary: "PNP-005 through PNP-008 cleared Delivery Readiness Gate",
      actorName: "Logistics Coordinator (Demo)",
      actorRole: "Logistics Specialist",
      createdAt: "2026-12-19T10:30:00.000Z",
    },
  ];

  baseDataset.riskScenarios = [scn1, scn2];
  baseDataset.activityLogs = activityLogs;

  return baseDataset;
}
