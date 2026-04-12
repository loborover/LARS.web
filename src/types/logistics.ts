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
  costPerUnit?: number; // Cost to process one unit at this node
  processingTime?: number; // Time in seconds to process one unit
}

export interface Feeder {
  id: string;
  sourceId: string;
  targetId: string;
  type: FeederType;
  status: Status;
  speed: number; // units per second
  load: number; // 0 to 1
  distance?: number; // Distance in meters
  costPerMeter?: number; // Cost to move one unit per meter
}

export interface Process {
  id: string;
  nodeId: string;
  name: string;
  status: Status;
  throughput: number; // units per hour
  efficiency: number; // 0 to 1
}

export interface FactoryState {
  nodes: FactoryNode[];
  feeders: Feeder[];
  processes: Process[];
}
