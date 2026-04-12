import React, { useState } from 'react';
import { FactoryMap } from './components/FactoryMap';
import { Sidebar } from './components/Sidebar';
import { AutoReport } from './components/AutoReport';
import { mockFactoryData } from './lib/mockData';
import { FactoryNode, Feeder } from './types/logistics';
import { LayoutDashboard, Factory, Activity, Box, Bell, Settings, FileText } from 'lucide-react';
import { TooltipProvider } from '@/components/ui/tooltip';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'reports'>('dashboard');
  const [selectedNode, setSelectedNode] = useState<FactoryNode | null>(null);
  const [selectedFeeder, setSelectedFeeder] = useState<Feeder | null>(null);
  const [mapImage, setMapImage] = useState<string | null>(null);

  const handleMapUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      setMapImage(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const totalLoad = mockFactoryData.nodes.reduce((acc, n) => acc + n.currentLoad, 0);
  const totalCapacity = mockFactoryData.nodes.reduce((acc, n) => acc + n.capacity, 0);
  const activeFeeders = mockFactoryData.feeders.filter(f => f.status === 'active').length;
  const errors = mockFactoryData.feeders.filter(f => f.status === 'error').length + 
                 mockFactoryData.processes.filter(p => p.status === 'error').length;

  return (
    <TooltipProvider>
      <div className="flex flex-col h-screen bg-black text-neutral-100 font-sans selection:bg-blue-500/30">
        {/* Header */}
        <header className="h-16 border-bottom border-neutral-800 bg-neutral-950 flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-900/20">
              <Factory className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight">LARS COMMAND</h1>
              <p className="text-[10px] text-neutral-500 font-mono uppercase tracking-widest">Logistics Automation Reports Service // Facility: NEXUS-01</p>
            </div>
          </div>

          <div className="flex items-center gap-8">
            <div className="hidden md:flex items-center gap-6">
              <div className="flex flex-col">
                <span className="text-[10px] text-neutral-500 uppercase font-bold tracking-tighter">Throughput</span>
                <span className="text-sm font-mono text-blue-400">1,240 <span className="text-[10px] text-neutral-600">u/h</span></span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-neutral-500 uppercase font-bold tracking-tighter">Active Feeders</span>
                <span className="text-sm font-mono text-green-400">{activeFeeders} / {mockFactoryData.feeders.length}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-neutral-500 uppercase font-bold tracking-tighter">System Load</span>
                <span className="text-sm font-mono text-neutral-200">{((totalLoad / totalCapacity) * 100).toFixed(1)}%</span>
              </div>
            </div>

            <div className="flex items-center gap-3 border-l border-neutral-800 pl-6">
              <button className="relative p-2 text-neutral-400 hover:text-white transition-colors">
                <Bell className="w-5 h-5" />
                {errors > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-neutral-950" />
                )}
              </button>
              <div className="w-8 h-8 rounded-full bg-neutral-800 border border-neutral-700 flex items-center justify-center text-[10px] font-bold">
                JD
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 flex overflow-hidden">
          {/* Left Navigation Rail */}
          <nav className="w-16 border-r border-neutral-800 bg-neutral-950 flex flex-col items-center py-6 gap-6 shrink-0">
            <button 
              onClick={() => setActiveTab('dashboard')}
              className={`p-3 rounded-xl transition-all ${activeTab === 'dashboard' ? 'bg-blue-600/10 text-blue-500 shadow-[0_0_20px_rgba(37,99,235,0.1)]' : 'text-neutral-600 hover:text-neutral-400'}`}
            >
              <LayoutDashboard className="w-6 h-6" />
            </button>
            <button 
              onClick={() => setActiveTab('reports')}
              className={`p-3 rounded-xl transition-all ${activeTab === 'reports' ? 'bg-blue-600/10 text-blue-500 shadow-[0_0_20px_rgba(37,99,235,0.1)]' : 'text-neutral-600 hover:text-neutral-400'}`}
            >
              <FileText className="w-6 h-6" />
            </button>
            <button className="p-3 text-neutral-600 hover:text-neutral-400 transition-colors">
              <Box className="w-6 h-6" />
            </button>
            <button className="p-3 text-neutral-600 hover:text-neutral-400 transition-colors">
              <Activity className="w-6 h-6" />
            </button>
            <div className="mt-auto">
              <button className="p-3 text-neutral-600 hover:text-neutral-400 transition-colors">
                <Settings className="w-6 h-6" />
              </button>
            </div>
          </nav>

          {/* Main Viewport */}
          {activeTab === 'dashboard' ? (
            <>
              <div className="flex-1 p-4 bg-black relative">
                <FactoryMap 
                  data={mockFactoryData} 
                  onSelectNode={setSelectedNode}
                  onSelectFeeder={setSelectedFeeder}
                  backgroundImage={mapImage}
                  onUploadMap={handleMapUpload}
                />
              </div>

              {/* Right Sidebar */}
              <Sidebar 
                selectedNode={selectedNode} 
                selectedFeeder={selectedFeeder}
                processes={mockFactoryData.processes}
              />
            </>
          ) : (
            <div className="flex-1 overflow-hidden">
              <AutoReport />
            </div>
          )}
        </main>

        {/* Footer Status Bar */}
        <footer className="h-8 bg-neutral-950 border-t border-neutral-800 px-4 flex items-center justify-between text-[10px] font-mono text-neutral-500 shrink-0">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
              DB CONNECTED
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
              VITE HMR: OFF
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span>LATENCY: 12ms</span>
            <span>UPTIME: 142:12:04</span>
            <span className="text-neutral-300">v2.4.0-STABLE</span>
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
}
