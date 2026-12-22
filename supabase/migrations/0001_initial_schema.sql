-- ============================================================================
-- EXPORT DELIVERY CONTROL — Order-to-Delivery Assurance Platform
-- Database Schema (PostgreSQL / Supabase)
-- Version: 1.0.0
-- Note: DEMO DATA — PUBLIC REFERENCE & SIMULATED OPERATIONS
--       Numeric(14,2) is used for all monetary values (no floats).
--       Timestamps use TIMESTAMPTZ (displayed in Europe/Istanbul in UI).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- ENUMS
-- ----------------------------------------------------------------------------
CREATE TYPE vehicle_config_code AS ENUM ('4x4', '6x4');

CREATE TYPE vehicle_status AS ENUM (
  'Planned',
  'Engineering',
  'Procurement',
  'Production',
  'Integration',
  'Quality Control',
  'Ready for Delivery',
  'Delivered',
  'Blocked'
);

CREATE TYPE stage_name AS ENUM (
  'Engineering',
  'Procurement',
  'Production',
  'Integration',
  'Quality',
  'Delivery'
);

CREATE TYPE stage_status AS ENUM (
  'Not Started',
  'In Progress',
  'Completed',
  'Delayed',
  'Blocked'
);

CREATE TYPE risk_level AS ENUM ('Low', 'Medium', 'High', 'Critical');

CREATE TYPE criticality_level AS ENUM ('Low', 'Medium', 'High', 'Critical');

CREATE TYPE procurement_status AS ENUM (
  'Planned',
  'Ordered',
  'In Transit',
  'Partially Delivered',
  'Delivered',
  'Delayed',
  'Blocked'
);

CREATE TYPE supplier_performance AS ENUM (
  'Preferred',
  'Standard',
  'Watch',
  'At Risk'
);

CREATE TYPE quality_check_category AS ENUM (
  'Configuration Verification',
  'Component Verification',
  'Integration Check',
  'Functional Test',
  'Documentation Review',
  'Final Quality Approval',
  'Delivery Acceptance'
);

CREATE TYPE quality_check_status AS ENUM (
  'Not Started',
  'In Progress',
  'Passed',
  'Failed',
  'Requires Review'
);

CREATE TYPE delivery_batch_status AS ENUM (
  'Planned',
  'Preparing',
  'Partially Ready',
  'Ready',
  'In Transit',
  'Delivered',
  'Delayed'
);

CREATE TYPE user_role AS ENUM (
  'Project Manager',
  'Production Planner',
  'Procurement Specialist',
  'Quality Engineer',
  'Logistics Specialist',
  'Executive'
);

-- ----------------------------------------------------------------------------
-- 1. DEPARTMENTS
-- ----------------------------------------------------------------------------
CREATE TABLE departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(24) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. USERS
-- ----------------------------------------------------------------------------
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  full_name VARCHAR(160) NOT NULL,
  role user_role NOT NULL,
  department_id UUID REFERENCES departments(id),
  is_demo_user BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. PROJECTS (Public Reference & Simulated Operational Metadata separated)
-- ----------------------------------------------------------------------------
CREATE TABLE projects (
  id VARCHAR(40) PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  customer_reference VARCHAR(160) NOT NULL,
  -- Public reference parameters (clearly separated from simulated ops)
  contract_value_usd NUMERIC(14, 2) NOT NULL,
  total_vehicles INTEGER NOT NULL CHECK (total_vehicles > 0),
  count_4x4 INTEGER NOT NULL DEFAULT 0,
  count_6x4 INTEGER NOT NULL DEFAULT 0,
  delivery_duration_days INTEGER NOT NULL,
  planned_delivery_year INTEGER NOT NULL,
  public_reference_note TEXT NOT NULL,
  -- Simulated project schedule parameters
  start_date DATE NOT NULL,
  baseline_end_date DATE NOT NULL,
  data_classification VARCHAR(80) NOT NULL DEFAULT 'DEMO DATA — PUBLIC REFERENCE & SIMULATED OPERATIONS',
  status VARCHAR(40) NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 4. VEHICLE CONFIGURATIONS
-- ----------------------------------------------------------------------------
CREATE TABLE vehicle_configurations (
  id VARCHAR(40) PRIMARY KEY,
  project_id VARCHAR(40) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  code vehicle_config_code NOT NULL,
  name VARCHAR(160) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  description TEXT,
  is_simulated BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, code)
);

-- ----------------------------------------------------------------------------
-- 5. SUPPLIERS (Simulated only)
-- ----------------------------------------------------------------------------
CREATE TABLE suppliers (
  id VARCHAR(40) PRIMARY KEY,
  name VARCHAR(160) NOT NULL UNIQUE,
  category VARCHAR(120) NOT NULL,
  contact_reference VARCHAR(160) NOT NULL,
  performance_status supplier_performance NOT NULL DEFAULT 'Standard',
  country_region VARCHAR(80),
  lead_time_reliability_pct NUMERIC(5, 2) NOT NULL DEFAULT 85.00,
  notes TEXT,
  is_simulated BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. COMPONENTS (Simulated catalog)
-- ----------------------------------------------------------------------------
CREATE TABLE components (
  id VARCHAR(40) PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  category VARCHAR(120) NOT NULL,
  criticality criticality_level NOT NULL,
  applicable_configuration VARCHAR(20) NOT NULL CHECK (applicable_configuration IN ('4x4', '6x4', 'ALL')),
  lead_time_days INTEGER NOT NULL CHECK (lead_time_days >= 0),
  unit_cost NUMERIC(14, 2) NOT NULL CHECK (unit_cost >= 0),
  currency VARCHAR(3) NOT NULL DEFAULT 'USD',
  stage_dependency stage_name NOT NULL DEFAULT 'Integration',
  notes TEXT,
  is_simulated BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 7. VEHICLES
-- ----------------------------------------------------------------------------
CREATE TABLE vehicles (
  id VARCHAR(40) PRIMARY KEY, -- e.g. PNP-001
  project_id VARCHAR(40) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  configuration_id VARCHAR(40) NOT NULL REFERENCES vehicle_configurations(id),
  configuration_type vehicle_config_code NOT NULL,
  serial_number VARCHAR(80) NOT NULL UNIQUE,
  production_status vehicle_status NOT NULL DEFAULT 'Planned',
  production_progress NUMERIC(5, 2) NOT NULL DEFAULT 0.00 CHECK (production_progress >= 0 AND production_progress <= 100),
  planned_start_date DATE NOT NULL,
  planned_completion_date DATE NOT NULL,
  actual_start_date DATE,
  actual_completion_date DATE,
  responsible_department VARCHAR(120) NOT NULL,
  current_stage stage_name NOT NULL DEFAULT 'Engineering',
  procurement_status procurement_status NOT NULL DEFAULT 'Planned',
  quality_status quality_check_status NOT NULL DEFAULT 'Not Started',
  delivery_readiness BOOLEAN NOT NULL DEFAULT FALSE,
  risk_level risk_level NOT NULL DEFAULT 'Low',
  documents_complete BOOLEAN NOT NULL DEFAULT FALSE,
  has_critical_blocker BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  is_simulated BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 8. PROCUREMENT ITEMS
-- ----------------------------------------------------------------------------
CREATE TABLE procurement_items (
  id VARCHAR(40) PRIMARY KEY, -- e.g. PRC-001
  project_id VARCHAR(40) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  supplier_id VARCHAR(40) NOT NULL REFERENCES suppliers(id),
  component_id VARCHAR(40) NOT NULL REFERENCES components(id),
  ordered_quantity INTEGER NOT NULL CHECK (ordered_quantity > 0),
  delivered_quantity INTEGER NOT NULL DEFAULT 0 CHECK (delivered_quantity >= 0),
  order_date DATE NOT NULL,
  planned_delivery_date DATE NOT NULL,
  actual_delivery_date DATE,
  procurement_status procurement_status NOT NULL DEFAULT 'Planned',
  criticality criticality_level NOT NULL,
  total_cost NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(3) NOT NULL DEFAULT 'USD',
  notes TEXT,
  is_simulated BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 9. VEHICLE <-> COMPONENT / PROCUREMENT REQUIREMENTS (Mapping table)
-- ----------------------------------------------------------------------------
CREATE TABLE vehicle_component_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id VARCHAR(40) NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  component_id VARCHAR(40) NOT NULL REFERENCES components(id) ON DELETE CASCADE,
  procurement_item_id VARCHAR(40) NOT NULL REFERENCES procurement_items(id) ON DELETE CASCADE,
  required_quantity INTEGER NOT NULL DEFAULT 1 CHECK (required_quantity > 0),
  is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
  allocation_status VARCHAR(32) NOT NULL DEFAULT 'Pending', -- Pending, Allocated, Delivered, Shortage
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (vehicle_id, procurement_item_id)
);

-- ----------------------------------------------------------------------------
-- 10. PRODUCTION MILESTONES (Vehicle Stage Timeline)
-- ----------------------------------------------------------------------------
CREATE TABLE production_milestones (
  id VARCHAR(60) PRIMARY KEY,
  vehicle_id VARCHAR(40) NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  stage stage_name NOT NULL,
  stage_order INTEGER NOT NULL CHECK (stage_order >= 1 AND stage_order <= 6),
  planned_date DATE NOT NULL,
  actual_date DATE,
  status stage_status NOT NULL DEFAULT 'Not Started',
  responsible_department VARCHAR(120) NOT NULL,
  is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (vehicle_id, stage)
);

-- ----------------------------------------------------------------------------
-- 11. QUALITY CHECKS
-- ----------------------------------------------------------------------------
CREATE TABLE quality_checks (
  id VARCHAR(60) PRIMARY KEY,
  vehicle_id VARCHAR(40) NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  check_category quality_check_category NOT NULL,
  description TEXT NOT NULL,
  is_required BOOLEAN NOT NULL DEFAULT TRUE,
  status quality_check_status NOT NULL DEFAULT 'Not Started',
  responsible_department VARCHAR(120) NOT NULL,
  planned_date DATE NOT NULL,
  completion_date DATE,
  evidence_reference VARCHAR(120),
  failure_reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (vehicle_id, check_category)
);

-- ----------------------------------------------------------------------------
-- 12. DELIVERY BATCHES
-- ----------------------------------------------------------------------------
CREATE TABLE delivery_batches (
  id VARCHAR(40) PRIMARY KEY, -- e.g. BAT-01
  project_id VARCHAR(40) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name VARCHAR(160) NOT NULL,
  batch_number INTEGER NOT NULL,
  planned_delivery_date DATE NOT NULL,
  actual_delivery_date DATE,
  destination_reference VARCHAR(160) NOT NULL,
  status delivery_batch_status NOT NULL DEFAULT 'Planned',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, batch_number)
);

-- ----------------------------------------------------------------------------
-- 13. DELIVERY BATCH VEHICLES
-- ----------------------------------------------------------------------------
CREATE TABLE delivery_batch_vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id VARCHAR(40) NOT NULL REFERENCES delivery_batches(id) ON DELETE CASCADE,
  vehicle_id VARCHAR(40) NOT NULL UNIQUE REFERENCES vehicles(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 14. RISK SCENARIOS
-- ----------------------------------------------------------------------------
CREATE TABLE risk_scenarios (
  id VARCHAR(40) PRIMARY KEY,
  project_id VARCHAR(40) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  supplier_id VARCHAR(40) NOT NULL REFERENCES suppliers(id),
  component_id VARCHAR(40) NOT NULL REFERENCES components(id),
  procurement_item_id VARCHAR(40) REFERENCES procurement_items(id),
  delay_days INTEGER NOT NULL CHECK (delay_days > 0),
  overall_risk_level risk_level NOT NULL,
  affected_vehicle_count INTEGER NOT NULL DEFAULT 0,
  affected_batch_count INTEGER NOT NULL DEFAULT 0,
  affected_work_package_count INTEGER NOT NULL DEFAULT 0,
  recommended_actions JSONB NOT NULL DEFAULT '[]'::jsonb,
  calculation_notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by VARCHAR(120) NOT NULL DEFAULT 'Demo Operator',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 15. RISK IMPACTS
-- ----------------------------------------------------------------------------
CREATE TABLE risk_impacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scenario_id VARCHAR(40) NOT NULL REFERENCES risk_scenarios(id) ON DELETE CASCADE,
  vehicle_id VARCHAR(40) NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  affected_stage stage_name NOT NULL,
  original_planned_date DATE NOT NULL,
  projected_date DATE NOT NULL,
  impact_days INTEGER NOT NULL,
  risk_level risk_level NOT NULL,
  affected_batch_id VARCHAR(40) REFERENCES delivery_batches(id),
  explanation TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (scenario_id, vehicle_id)
);

-- ----------------------------------------------------------------------------
-- 16. ACTIVITY LOGS
-- ----------------------------------------------------------------------------
CREATE TABLE activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id VARCHAR(40) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  entity_type VARCHAR(60) NOT NULL,
  entity_id VARCHAR(60) NOT NULL,
  action VARCHAR(100) NOT NULL,
  summary TEXT NOT NULL,
  details JSONB,
  actor_name VARCHAR(120) NOT NULL,
  actor_role user_role NOT NULL DEFAULT 'Project Manager',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- INDEXES
-- ----------------------------------------------------------------------------
CREATE INDEX idx_vehicles_project_status ON vehicles(project_id, production_status);
CREATE INDEX idx_vehicles_risk ON vehicles(risk_level);
CREATE INDEX idx_procurement_supplier ON procurement_items(supplier_id);
CREATE INDEX idx_procurement_status ON procurement_items(procurement_status);
CREATE INDEX idx_vcr_vehicle ON vehicle_component_requirements(vehicle_id);
CREATE INDEX idx_vcr_procurement ON vehicle_component_requirements(procurement_item_id);
CREATE INDEX idx_milestones_vehicle ON production_milestones(vehicle_id);
CREATE INDEX idx_quality_vehicle ON quality_checks(vehicle_id);
CREATE INDEX idx_activity_project_time ON activity_logs(project_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- UPDATED_AT TRIGGER
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_projects_updated_at BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_vehicles_updated_at BEFORE UPDATE ON vehicles FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_suppliers_updated_at BEFORE UPDATE ON suppliers FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_components_updated_at BEFORE UPDATE ON components FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_procurement_updated_at BEFORE UPDATE ON procurement_items FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_milestones_updated_at BEFORE UPDATE ON production_milestones FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_quality_updated_at BEFORE UPDATE ON quality_checks FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_batches_updated_at BEFORE UPDATE ON delivery_batches FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (Baseline policies for PoC deployment)
-- ----------------------------------------------------------------------------
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE components ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_component_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE quality_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_batch_vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE risk_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE risk_impacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

-- Note: Restrict write access to authenticated roles in production.
-- Example policy template:
CREATE POLICY "Authenticated read projects" ON projects FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read vehicles" ON vehicles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read suppliers" ON suppliers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read components" ON components FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read procurement_items" ON procurement_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read quality_checks" ON quality_checks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read delivery_batches" ON delivery_batches FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read risk_scenarios" ON risk_scenarios FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read activity_logs" ON activity_logs FOR SELECT TO authenticated USING (true);
