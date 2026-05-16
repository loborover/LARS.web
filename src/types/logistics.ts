export type NodeType = 'storage' | 'buffer' | 'dock' | 'workstation';
export type FeederType = 'conveyor' | 'agv' | 'manual';
export type Status = 'active' | 'idle' | 'error' | 'maintenance';

export interface FactoryNode {
  id: string;
  name: string;
  type: NodeType;
  x: number;
  y: number;
  capacity: number;
  currentLoad: number;
  costPerUnit?: number;
  processingTime?: number;
}

export interface Feeder {
  id: string;
  sourceId: string;
  targetId: string;
  type: FeederType;
  status: Status;
  speed: number;
  load: number;
  distance?: number;
  costPerMeter?: number;
}

export interface Process {
  id: string;
  nodeId: string;
  name: string;
  status: Status;
  throughput: number;
  efficiency: number;
}

export interface FactoryState {
  nodes: FactoryNode[];
  feeders: Feeder[];
  processes: Process[];
}

// --- Phase 5 New Types ---

export interface DateHeader {
  label: string;   // "D-Day", "D+1", ...
  date: string;    // "2026-05-16"
  week: number;    // ISO week number
}

export interface PsiRowFull {
  item_id: number;
  part_number: string;
  description: string;
  level: number;
  supply_type: string | null;
  uom: string;
  vendor_raw: string | null;
  lower_vendor_raw: string | null;
  tech_spec: string | null;
  inventory_qty: number;
  defect_qty: number;
  is_picked: boolean;
  daily_demand: Record<string, number>; // key: "D-Day", "D+1", ...
  date_headers: DateHeader[];
  expeditor_name: string | null;
}

// --- Phase 8 New Types ---

export interface DailyLotView {
  wo_number: string | null;
  model_code: string;
  lot_number: string;
  daily_qty: number;
  planned_qty: number;
  output_qty: number;
  sort_order: number;
}

export interface DailyLineView {
  line_code: string;
  line_name: string;
  lots: DailyLotView[];
  total_daily_qty: number;
}

export interface DailyPlanViewResponse {
  date: string;
  lines: DailyLineView[];
  total_qty: number;
}
