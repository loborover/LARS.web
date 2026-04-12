import { FactoryNode, Feeder, FactoryState } from '@/src/types/logistics';

export const mockFactoryData: FactoryState = {
  nodes: [
    { id: 'n1', name: 'Raw Material Dock', type: 'dock', x: 100, y: 100, capacity: 1000, currentLoad: 450, costPerUnit: 0.5, processingTime: 10 },
    { id: 'n2', name: 'Primary Buffer', type: 'buffer', x: 300, y: 100, capacity: 500, currentLoad: 120, costPerUnit: 0.2, processingTime: 5 },
    { id: 'n3', name: 'Assembly Line A', type: 'workstation', x: 500, y: 100, capacity: 200, currentLoad: 80, costPerUnit: 2.5, processingTime: 45 },
    { id: 'n4', name: 'Assembly Line B', type: 'workstation', x: 500, y: 300, capacity: 200, currentLoad: 150, costPerUnit: 2.8, processingTime: 50 },
    { id: 'n5', name: 'Quality Control', type: 'buffer', x: 700, y: 200, capacity: 300, currentLoad: 45, costPerUnit: 1.2, processingTime: 20 },
    { id: 'n6', name: 'Finished Goods Storage', type: 'storage', x: 900, y: 200, capacity: 2000, currentLoad: 1200, costPerUnit: 0.1, processingTime: 2 },
    { id: 'n7', name: 'Secondary Buffer', type: 'buffer', x: 300, y: 300, capacity: 500, currentLoad: 300, costPerUnit: 0.2, processingTime: 5 },
  ],
  feeders: [
    { id: 'f1', sourceId: 'n1', targetId: 'n2', type: 'conveyor', status: 'active', speed: 5, load: 0.6, distance: 20, costPerMeter: 0.05 },
    { id: 'f2', sourceId: 'n2', targetId: 'n3', type: 'conveyor', status: 'active', speed: 3, load: 0.4, distance: 15, costPerMeter: 0.05 },
    { id: 'f3', sourceId: 'n1', targetId: 'n7', type: 'agv', status: 'idle', speed: 10, load: 0, distance: 40, costPerMeter: 0.12 },
    { id: 'f4', sourceId: 'n7', targetId: 'n4', type: 'conveyor', status: 'active', speed: 3, load: 0.8, distance: 15, costPerMeter: 0.05 },
    { id: 'f5', sourceId: 'n3', targetId: 'n5', type: 'conveyor', status: 'active', speed: 2, load: 0.2, distance: 25, costPerMeter: 0.05 },
    { id: 'f6', sourceId: 'n4', targetId: 'n5', type: 'conveyor', status: 'error', speed: 0, load: 0.9, distance: 25, costPerMeter: 0.05 },
    { id: 'f7', sourceId: 'n5', targetId: 'n6', type: 'manual', status: 'active', speed: 1, load: 0.1, distance: 30, costPerMeter: 0.20 },
  ],
  processes: [
    { id: 'p1', nodeId: 'n3', name: 'Robot Arm A1', status: 'active', throughput: 120, efficiency: 0.95 },
    { id: 'p2', nodeId: 'n4', name: 'Robot Arm B1', status: 'maintenance', throughput: 0, efficiency: 0 },
    { id: 'p3', nodeId: 'n5', name: 'Visual Inspection', status: 'active', throughput: 300, efficiency: 0.88 },
  ]
};
