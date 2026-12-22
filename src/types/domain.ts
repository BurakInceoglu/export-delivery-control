export type VehicleConfigCode = "4x4" | "6x4";

export type VehicleStatus =
  | "Planned"
  | "Engineering"
  | "Procurement"
  | "Production"
  | "Integration"
  | "Quality Control"
  | "Ready for Delivery"
  | "Delivered"
  | "Blocked";

export const VEHICLE_STATUSES: VehicleStatus[] = [
  "Planned",
  "Engineering",
  "Procurement",
  "Production",
  "Integration",
  "Quality Control",
  "Ready for Delivery",
  "Delivered",
  "Blocked",
];

export type StageName =
  | "Engineering"
  | "Procurement"
  | "Production"
  | "Integration"
  | "Quality"
  | "Delivery";

export const STAGE_ORDER: StageName[] = [
  "Engineering",
  "Procurement",
  "Production",
  "Integration",
  "Quality",
  "Delivery",
];

export type StageStatus =
  | "Not Started"
  | "In Progress"
  | "Completed"
  | "Delayed"
  | "Blocked";

export type RiskLevel = "Low" | "Medium" | "High" | "Critical";

export type CriticalityLevel = "Low" | "Medium" | "High" | "Critical";

export type ProcurementStatus =
  | "Planned"
  | "Ordered"
  | "In Transit"
  | "Partially Delivered"
  | "Delivered"
  | "Delayed"
  | "Blocked";

export const PROCUREMENT_STATUSES: ProcurementStatus[] = [
  "Planned",
  "Ordered",
  "In Transit",
  "Partially Delivered",
  "Delivered",
  "Delayed",
  "Blocked",
];

export type SupplierPerformance = "Preferred" | "Standard" | "Watch" | "At Risk";

export type QualityCheckCategory =
  | "Configuration Verification"
  | "Component Verification"
  | "Integration Check"
  | "Functional Test"
  | "Documentation Review"
  | "Final Quality Approval"
  | "Delivery Acceptance";

export const QUALITY_CHECK_CATEGORIES: QualityCheckCategory[] = [
  "Configuration Verification",
  "Component Verification",
  "Integration Check",
  "Functional Test",
  "Documentation Review",
  "Final Quality Approval",
  "Delivery Acceptance",
];

export type QualityCheckStatus =
  | "Not Started"
  | "In Progress"
  | "Passed"
  | "Failed"
  | "Requires Review";

export const QUALITY_CHECK_STATUSES: QualityCheckStatus[] = [
  "Not Started",
  "In Progress",
  "Passed",
  "Failed",
  "Requires Review",
];

export type DeliveryBatchStatus =
  | "Planned"
  | "Preparing"
  | "Partially Ready"
  | "Ready"
  | "In Transit"
  | "Delivered"
  | "Delayed";

export type UserRole =
  | "Project Manager"
  | "Production Planner"
  | "Procurement Specialist"
  | "Quality Engineer"
  | "Logistics Specialist"
  | "Executive";

export const USER_ROLES: UserRole[] = [
  "Project Manager",
  "Production Planner",
  "Procurement Specialist",
  "Quality Engineer",
  "Logistics Specialist",
  "Executive",
];

export type AllocationStatus = "Pending" | "Allocated" | "Delivered" | "Shortage";

export interface Project {
  id: string;
  code: string;
  name: string;
  customerReference: string;
  // Public reference parameters (separated from simulated ops)
  contractValueUsd: number;
  totalVehicles: number;
  count4x4: number;
  count6x4: number;
  deliveryDurationDays: number;
  plannedDeliveryYear: number;
  publicReferenceNote: string;
  // Simulated operational schedule
  startDate: string; // YYYY-MM-DD
  baselineEndDate: string; // YYYY-MM-DD
  dataClassification: string;
  status: "Active" | "Completed" | "On Hold";
  createdAt: string;
  updatedAt: string;
}

export interface VehicleConfiguration {
  id: string;
  projectId: string;
  code: VehicleConfigCode;
  name: string;
  quantity: number;
  description: string;
  isSimulated: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  category: string;
  contactReference: string;
  performanceStatus: SupplierPerformance;
  countryRegion: string;
  leadTimeReliabilityPct: number;
  notes: string;
  isSimulated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ComponentItem {
  id: string;
  name: string;
  category: string;
  criticality: CriticalityLevel;
  applicableConfiguration: VehicleConfigCode | "ALL";
  leadTimeDays: number;
  unitCost: number;
  currency: "USD";
  stageDependency: StageName;
  notes: string;
  isSimulated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Vehicle {
  id: string; // PNP-001 ... PNP-044
  projectId: string;
  configurationId: string;
  configurationType: VehicleConfigCode;
  serialNumber: string;
  productionStatus: VehicleStatus;
  productionProgress: number; // 0-100
  plannedStartDate: string;
  plannedCompletionDate: string;
  actualStartDate: string | null;
  actualCompletionDate: string | null;
  responsibleDepartment: string;
  currentStage: StageName;
  procurementStatus: ProcurementStatus;
  qualityStatus: QualityCheckStatus;
  deliveryReadiness: boolean;
  riskLevel: RiskLevel;
  documentsComplete: boolean;
  hasCriticalBlocker: boolean;
  notes: string;
  isSimulated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProcurementItem {
  id: string;
  projectId: string;
  supplierId: string;
  componentId: string;
  orderedQuantity: number;
  deliveredQuantity: number;
  orderDate: string;
  plannedDeliveryDate: string;
  actualDeliveryDate: string | null;
  procurementStatus: ProcurementStatus;
  criticality: CriticalityLevel;
  totalCost: number;
  currency: "USD";
  notes: string;
  isSimulated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleComponentRequirement {
  id: string;
  vehicleId: string;
  componentId: string;
  procurementItemId: string;
  requiredQuantity: number;
  isMandatory: boolean;
  allocationStatus: AllocationStatus;
}

export interface ProductionMilestone {
  id: string;
  vehicleId: string;
  stage: StageName;
  stageOrder: number;
  plannedDate: string;
  actualDate: string | null;
  status: StageStatus;
  responsibleDepartment: string;
  isMandatory: boolean;
  notes: string;
  updatedAt: string;
}

export interface QualityCheck {
  id: string;
  vehicleId: string;
  checkCategory: QualityCheckCategory;
  description: string;
  isRequired: boolean;
  status: QualityCheckStatus;
  responsibleDepartment: string;
  plannedDate: string;
  completionDate: string | null;
  evidenceReference: string | null;
  failureReason: string | null;
  notes: string;
  updatedAt: string;
}

export interface DeliveryBatch {
  id: string;
  projectId: string;
  name: string;
  batchNumber: number;
  plannedDeliveryDate: string;
  actualDeliveryDate: string | null;
  destinationReference: string;
  status: DeliveryBatchStatus;
  vehicleIds: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface RiskImpact {
  vehicleId: string;
  configurationType: VehicleConfigCode;
  currentStatus: VehicleStatus;
  affectedStage: StageName;
  originalPlannedDate: string;
  projectedDate: string;
  impactDays: number;
  riskLevel: RiskLevel;
  affectedBatchId: string | null;
  affectedQualityChecks: number;
  explanation: string;
}

export interface RiskScenario {
  id: string;
  projectId: string;
  name: string;
  description: string;
  supplierId: string;
  componentId: string;
  procurementItemId: string | null;
  delayDays: number;
  overallRiskLevel: RiskLevel;
  affectedVehicleCount: number;
  affectedBatchCount: number;
  affectedWorkPackageCount: number;
  affectedBatchIds: string[];
  affectedWorkPackages: string[];
  impacts: RiskImpact[];
  recommendedActions: string[];
  calculationNotes: string[];
  createdBy: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  projectId: string;
  entityType:
    | "Project"
    | "Vehicle"
    | "Procurement"
    | "Supplier"
    | "QualityCheck"
    | "DeliveryBatch"
    | "RiskScenario";
  entityId: string;
  action: string;
  summary: string;
  details?: string;
  actorName: string;
  actorRole: UserRole;
  createdAt: string;
}

export interface DemoDataset {
  version: string;
  referenceDate: string; // Fixed simulated "today" for deterministic overdue checks
  project: Project;
  configurations: VehicleConfiguration[];
  suppliers: Supplier[];
  components: ComponentItem[];
  vehicles: Vehicle[];
  procurementItems: ProcurementItem[];
  vehicleComponentRequirements: VehicleComponentRequirement[];
  productionMilestones: ProductionMilestone[];
  qualityChecks: QualityCheck[];
  deliveryBatches: DeliveryBatch[];
  riskScenarios: RiskScenario[];
  activityLogs: ActivityLog[];
}

export interface DeliveryReadinessEvaluation {
  vehicleId: string;
  isEligible: boolean;
  readinessPct: number;
  missingProductionStages: StageName[];
  missingMandatoryComponents: string[];
  incompleteQualityChecks: QualityCheckCategory[];
  failedQualityChecks: QualityCheckCategory[];
  missingDocuments: boolean;
  hasCriticalBlocker: boolean;
  reasons: string[];
}

export interface ProjectKPIs {
  totalVehicles: number;
  vehiclesInProduction: number;
  vehiclesCompleted: number;
  vehiclesReadyForDelivery: number;
  vehiclesDelivered: number;
  delayedVehicles: number;
  blockedVehicles: number;
  criticalProcurementItems: number;
  delayedProcurementItems: number;
  openQualityIssues: number;
  overallProjectProgress: number;
  overallRiskLevel: RiskLevel;
  count4x4: number;
  count6x4: number;
}
