import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { FactoryNode, Feeder, FactoryState } from '@/src/types/logistics';
import { motion, AnimatePresence } from 'motion/react';

interface FactoryMapProps {
  data: FactoryState;
  onSelectNode: (node: FactoryNode | null) => void;
  onSelectFeeder: (feeder: Feeder | null) => void;
  backgroundImage?: string | null;
  onUploadMap?: (file: File) => void;
}

export const FactoryMap: React.FC<FactoryMapProps> = ({ 
  data, 
  onSelectNode, 
  onSelectFeeder, 
  backgroundImage,
  onUploadMap 
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [zoom, setZoom] = useState({ k: 1, x: 0, y: 0 });

  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    const width = svgRef.current.clientWidth;
    const height = svgRef.current.clientHeight;

    svg.selectAll('*').remove();

    const g = svg.append('g');

    // Draw Background Image if exists
    if (backgroundImage) {
      g.append('image')
        .attr('xlink:href', backgroundImage)
        .attr('width', 2000) // Large default size
        .attr('height', 2000)
        .attr('x', 0)
        .attr('y', 0)
        .attr('opacity', 0.4);
    }

    // Zoom behavior
    const zoomBehavior = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.5, 5])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
        setZoom(event.transform);
      });

    svg.call(zoomBehavior);

    // Draw Feeders (Lines)
    const feeders = g.selectAll<SVGGElement, Feeder>('.feeder-group')
      .data(data.feeders)
      .enter()
      .append('g')
      .attr('class', 'feeder-group')
      .on('click', (event, d) => {
        event.stopPropagation();
        onSelectFeeder(d);
        onSelectNode(null);
      });

    feeders.append('line')
      .attr('class', 'feeder-line')
      .attr('x1', (d: Feeder) => data.nodes.find(n => n.id === d.sourceId)?.x || 0)
      .attr('y1', (d: Feeder) => data.nodes.find(n => n.id === d.sourceId)?.y || 0)
      .attr('x2', (d: Feeder) => data.nodes.find(n => n.id === d.targetId)?.x || 0)
      .attr('y2', (d: Feeder) => data.nodes.find(n => n.id === d.targetId)?.y || 0)
      .attr('stroke', (d: Feeder) => {
        if (d.status === 'error') return '#ef4444';
        if (d.status === 'idle') return '#525252';
        return '#3b82f6';
      })
      .attr('stroke-width', 4)
      .attr('stroke-linecap', 'round')
      .attr('opacity', 0.6)
      .style('cursor', 'pointer');

    // Flow animation (particles)
    feeders.filter((d: Feeder) => d.status === 'active' && d.load > 0)
      .each(function(d: Feeder) {
        const group = d3.select<SVGGElement, Feeder>(this);
        const source = data.nodes.find(n => n.id === d.sourceId);
        const target = data.nodes.find(n => n.id === d.targetId);
        if (!source || !target) return;

        const animate = () => {
          group.append('circle')
            .attr('r', 3)
            .attr('fill', '#60a5fa')
            .attr('cx', source.x)
            .attr('cy', source.y)
            .transition()
            .duration(2000 / (d.speed || 1))
            .ease(d3.easeLinear)
            .attr('cx', target.x)
            .attr('cy', target.y)
            .remove()
            .on('end', animate);
        };
        
        // Staggered start
        for(let i=0; i<3; i++) {
            setTimeout(animate, i * 700);
        }
      });

    // Draw Nodes
    const nodes = g.selectAll<SVGGElement, FactoryNode>('.node-group')
      .data(data.nodes)
      .enter()
      .append('g')
      .attr('class', 'node-group')
      .attr('transform', (d: FactoryNode) => `translate(${d.x}, ${d.y})`)
      .on('click', (event, d: FactoryNode) => {
        event.stopPropagation();
        onSelectNode(d);
        onSelectFeeder(null);
      })
      .style('cursor', 'pointer');

    // Node shape based on type
    nodes.append('rect')
      .attr('x', -25)
      .attr('y', -25)
      .attr('width', 50)
      .attr('height', 50)
      .attr('rx', (d: FactoryNode) => d.type === 'storage' ? 4 : 25)
      .attr('fill', '#171717')
      .attr('stroke', (d: FactoryNode) => {
          const loadRatio = d.currentLoad / d.capacity;
          if (loadRatio > 0.9) return '#ef4444';
          if (loadRatio > 0.7) return '#f59e0b';
          return '#262626';
      })
      .attr('stroke-width', 2);

    // Load indicator (inner fill)
    nodes.append('rect')
      .attr('x', -20)
      .attr('y', (d: FactoryNode) => 20 - (40 * (d.currentLoad / d.capacity)))
      .attr('width', 40)
      .attr('height', (d: FactoryNode) => 40 * (d.currentLoad / d.capacity))
      .attr('rx', 2)
      .attr('fill', '#3b82f6')
      .attr('opacity', 0.3);

    // Node labels
    nodes.append('text')
      .attr('y', 40)
      .attr('text-anchor', 'middle')
      .attr('fill', '#a3a3a3')
      .attr('font-size', '10px')
      .attr('font-family', 'Inter, sans-serif')
      .text((d: FactoryNode) => d.name);

    // Type icon placeholder (simplified)
    nodes.append('circle')
      .attr('r', 5)
      .attr('fill', (d: FactoryNode) => {
          switch(d.type) {
              case 'dock': return '#10b981';
              case 'workstation': return '#8b5cf6';
              case 'storage': return '#3b82f6';
              default: return '#737373';
          }
      });

    // Background click to deselect
    svg.on('click', () => {
      onSelectNode(null);
      onSelectFeeder(null);
    });

  }, [data, onSelectNode, onSelectFeeder]);

  return (
    <div className="relative w-full h-full bg-[#0a0a0a] overflow-hidden rounded-xl border border-neutral-800 shadow-2xl">
      <svg ref={svgRef} className="w-full h-full" />
      
      {/* HUD Overlay */}
      <div className="absolute top-4 left-4 flex flex-col gap-2 pointer-events-none">
        <div className="bg-black/60 backdrop-blur-md border border-white/10 p-3 rounded-lg pointer-events-auto">
          <h3 className="text-[10px] uppercase tracking-widest text-neutral-500 font-bold mb-1">System Status</h3>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs font-mono text-neutral-300">Operational</span>
            </div>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="text-[10px] bg-neutral-800 hover:bg-neutral-700 text-neutral-300 px-2 py-1 rounded border border-neutral-700 transition-colors"
            >
              UPLOAD MAP
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file && onUploadMap) onUploadMap(file);
              }}
            />
          </div>
        </div>
      </div>

      <div className="absolute bottom-4 right-4 flex flex-col gap-2 pointer-events-none">
        <div className="bg-black/60 backdrop-blur-md border border-white/10 p-2 rounded-lg text-[10px] font-mono text-neutral-500">
          ZOOM: {zoom.k.toFixed(2)}x | X: {zoom.x.toFixed(0)} Y: {zoom.y.toFixed(0)}
        </div>
      </div>
    </div>
  );
};
