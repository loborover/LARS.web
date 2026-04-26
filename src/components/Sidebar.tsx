import React from 'react';
import { FactoryNode, Feeder, Process, Status } from '@/src/types/logistics';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { ScrollArea } from '../../components/ui/scroll-area';
import { Separator } from '../../components/ui/separator';
import { Box, Activity, Zap, AlertTriangle, Settings, Database, Truck, DollarSign, Clock, MapPin } from 'lucide-react';

interface SidebarProps {
  selectedNode: FactoryNode | null;
  selectedFeeder: Feeder | null;
  processes: Process[];
}

const StatusBadge = ({ status }: { status: Status }) => {
  const variants: Record<Status, string> = {
    active: 'bg-green-500/10 text-green-500 border-green-500/20',
    idle: 'bg-neutral-500/10 text-neutral-500 border-neutral-500/20',
    error: 'bg-red-500/10 text-red-500 border-red-500/20',
    maintenance: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
  };

  return (
    <Badge variant="outline" className={variants[status]}>
      {status.toUpperCase()}
    </Badge>
  );
};

export const Sidebar: React.FC<SidebarProps> = ({ selectedNode, selectedFeeder, processes }) => {
  const nodeProcesses = selectedNode ? processes.filter(p => p.nodeId === selectedNode.id) : [];

  return (
    <div className="w-80 h-full flex flex-col gap-4 p-4 bg-neutral-950 border-l border-neutral-800">
      <ScrollArea className="flex-1 pr-4">
        {!selectedNode && !selectedFeeder ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-40">
            <Activity className="w-12 h-12 mb-4" />
            <p className="text-sm font-medium">Select a node or feeder to view telemetry data</p>
          </div>
        ) : selectedNode ? (
          <div className="flex flex-col gap-6">
            <section>
              <div className="flex items-center gap-2 mb-2">
                <Database className="w-4 h-4 text-blue-500" />
                <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-500">Node Telemetry</h2>
              </div>
              <h1 className="text-xl font-bold text-neutral-100 mb-1">{selectedNode.name}</h1>
              <div className="flex gap-2 mb-4">
                <Badge variant="secondary" className="bg-neutral-800 text-neutral-300 border-neutral-700">
                  {selectedNode.type.toUpperCase()}
                </Badge>
                <Badge variant="outline" className="border-neutral-700 text-neutral-400">
                  ID: {selectedNode.id}
                </Badge>
              </div>

              <Card className="bg-neutral-900 border-neutral-800">
                <CardContent className="pt-6 flex flex-col gap-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-neutral-500">Current Load</span>
                      <span className="text-neutral-200 font-mono">{selectedNode.currentLoad} / {selectedNode.capacity}</span>
                    </div>
                    <div className="w-full h-2 bg-neutral-800 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-500 transition-all duration-500" 
                        style={{ width: `${(selectedNode.currentLoad / selectedNode.capacity) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-neutral-950 rounded-lg border border-neutral-800">
                      <p className="text-[10px] text-neutral-500 uppercase font-bold mb-1">Utilization</p>
                      <p className="text-lg font-mono text-neutral-200">{((selectedNode.currentLoad / selectedNode.capacity) * 100).toFixed(1)}%</p>
                    </div>
                    <div className="p-3 bg-neutral-950 rounded-lg border border-neutral-800">
                      <p className="text-[10px] text-neutral-500 uppercase font-bold mb-1">Available</p>
                      <p className="text-lg font-mono text-neutral-200">{selectedNode.capacity - selectedNode.currentLoad}</p>
                    </div>
                  </div>

                  <Separator className="bg-neutral-800" />
                  
                  <div className="space-y-3">
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Cost Analysis</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex items-center gap-2 text-xs text-neutral-400">
                        <DollarSign className="w-3 h-3 text-green-500" />
                        <span>Unit Cost: ${selectedNode.costPerUnit?.toFixed(2)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-neutral-400">
                        <Clock className="w-3 h-3 text-blue-500" />
                        <span>Time: {selectedNode.processingTime}s</span>
                      </div>
                    </div>
                    <div className="p-2 bg-blue-500/5 border border-blue-500/10 rounded text-[10px] text-blue-400">
                      Estimated Daily Node Cost: <span className="font-bold">${((selectedNode.costPerUnit || 0) * selectedNode.currentLoad * 24).toFixed(2)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </section>

            <Separator className="bg-neutral-800" />

            <section>
              <div className="flex items-center gap-2 mb-4">
                <Settings className="w-4 h-4 text-purple-500" />
                <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-500">Processes</h2>
              </div>
              {nodeProcesses.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {nodeProcesses.map(p => (
                    <Card key={p.id} className="bg-neutral-900 border-neutral-800">
                      <CardHeader className="p-4 pb-2">
                        <div className="flex justify-between items-start">
                          <CardTitle className="text-sm font-bold text-neutral-200">{p.name}</CardTitle>
                          <StatusBadge status={p.status} />
                        </div>
                      </CardHeader>
                      <CardContent className="p-4 pt-0">
                        <div className="flex justify-between items-center text-xs mt-2">
                          <span className="text-neutral-500">Throughput</span>
                          <span className="text-neutral-200 font-mono">{p.throughput} u/h</span>
                        </div>
                        <div className="flex justify-between items-center text-xs mt-1">
                          <span className="text-neutral-500">Efficiency</span>
                          <span className="text-neutral-200 font-mono">{(p.efficiency * 100).toFixed(0)}%</span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-neutral-600 italic">No active processes at this node.</p>
              )}
            </section>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <section>
              <div className="flex items-center gap-2 mb-2">
                <Truck className="w-4 h-4 text-orange-500" />
                <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-500">Feeder Telemetry</h2>
              </div>
              <h1 className="text-xl font-bold text-neutral-100 mb-1">Feeder {selectedFeeder?.id}</h1>
              <div className="flex gap-2 mb-4">
                <Badge variant="secondary" className="bg-neutral-800 text-neutral-300 border-neutral-700">
                  {selectedFeeder?.type.toUpperCase()}
                </Badge>
                <StatusBadge status={selectedFeeder?.status || 'idle'} />
              </div>

              <Card className="bg-neutral-900 border-neutral-800">
                <CardContent className="pt-6 flex flex-col gap-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-neutral-950 rounded-lg border border-neutral-800">
                      <p className="text-[10px] text-neutral-500 uppercase font-bold mb-1">Speed</p>
                      <p className="text-lg font-mono text-neutral-200">{selectedFeeder?.speed} m/s</p>
                    </div>
                    <div className="p-3 bg-neutral-950 rounded-lg border border-neutral-800">
                      <p className="text-[10px] text-neutral-500 uppercase font-bold mb-1">Load</p>
                      <p className="text-lg font-mono text-neutral-200">{((selectedFeeder?.load || 0) * 100).toFixed(0)}%</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-neutral-500">Source</span>
                      <span className="text-neutral-300">{selectedFeeder?.sourceId}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-neutral-500">Target</span>
                      <span className="text-neutral-300">{selectedFeeder?.targetId}</span>
                    </div>
                  </div>

                  <Separator className="bg-neutral-800" />

                  <div className="space-y-3">
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Logistics Metrics</h3>
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2 text-xs text-neutral-400">
                        <MapPin className="w-3 h-3 text-orange-500" />
                        <span>Distance: {selectedFeeder?.distance}m</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-neutral-400">
                        <DollarSign className="w-3 h-3 text-green-500" />
                        <span>Transport Cost: ${((selectedFeeder?.costPerMeter || 0) * (selectedFeeder?.distance || 0)).toFixed(2)} / unit</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-neutral-400">
                        <Clock className="w-3 h-3 text-blue-500" />
                        <span>Transit Time: {((selectedFeeder?.distance || 0) / (selectedFeeder?.speed || 1)).toFixed(1)}s</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </section>

            {selectedFeeder?.status === 'error' && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex gap-3">
                <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-red-500 uppercase mb-1">System Alert</p>
                  <p className="text-xs text-red-400/80 leading-relaxed">
                    Mechanical failure detected in conveyor drive motor. Maintenance team dispatched.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </ScrollArea>

      <div className="p-4 bg-neutral-900 rounded-xl border border-neutral-800">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Global Controls</h3>
          <Zap className="w-3 h-3 text-yellow-500" />
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-[10px] text-neutral-400 uppercase font-bold">
              <span>Simulation Speed</span>
              <span>1.0x</span>
            </div>
            <div className="h-1 bg-neutral-800 rounded-full overflow-hidden">
              <div className="h-full w-1/2 bg-neutral-400" />
            </div>
          </div>
          <button className="w-full py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-bold rounded-lg transition-colors">
            EMERGENCY STOP
          </button>
        </div>
      </div>
    </div>
  );
};
