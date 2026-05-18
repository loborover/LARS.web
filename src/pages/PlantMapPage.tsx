import { useState, useRef, useCallback, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Plus, Trash2, ArrowRight, Save, ZoomIn, ZoomOut, RotateCcw, ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import React from 'react';

// ── 타입 ─────────────────────────────────────────────────────────────────

interface Zone {
  id?: number;
  name: string;
  zone_type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  description?: string;
}

interface Route {
  id?: number;
  from_zone_id: number;
  to_zone_id: number;
  route_type: string;
  label?: string;
  distance_m: number;
  duration_sec: number;
  is_bidirectional: boolean;
}

// ── 상수 ─────────────────────────────────────────────────────────────────

const ZONE_TYPES = [
  { value: 'inbound',  label: '입고',     color: '#3b82f6' },
  { value: 'storage',  label: '창고',     color: '#8b5cf6' },
  { value: 'assembly', label: '조립/생산', color: '#10b981' },
  { value: 'outbound', label: '출고',     color: '#f59e0b' },
  { value: 'office',   label: '사무실',   color: '#6b7280' },
  { value: 'aisle',    label: '통로',     color: '#d1d5db' },
];

const ROUTE_TYPES = [
  { value: 'forklift',  label: '지게차',   dash: '' },
  { value: 'conveyor',  label: '컨베이어', dash: '8,4' },
  { value: 'agv',       label: 'AGV',      dash: '4,4' },
  { value: 'manual',    label: '수작업',   dash: '2,4' },
];

const CANVAS_W = 1200;
const CANVAS_H = 800;

// ── 헬퍼 ─────────────────────────────────────────────────────────────────

function zoneCenterX(z: Zone) { return z.x + z.width / 2; }
function zoneCenterY(z: Zone) { return z.y + z.height / 2; }
function getZoneColor(type: string) {
  return ZONE_TYPES.find(t => t.value === type)?.color ?? '#94a3b8';
}
function getRouteDash(type: string) {
  return ROUTE_TYPES.find(t => t.value === type)?.dash ?? '';
}

// 화살표 끝점: zone 테두리와 교차하는 지점
function edgePoint(z: Zone, cx: number, cy: number): [number, number] {
  const dx = cx - zoneCenterX(z);
  const dy = cy - zoneCenterY(z);
  const scaleX = dx !== 0 ? z.width / 2 / Math.abs(dx) : Infinity;
  const scaleY = dy !== 0 ? z.height / 2 / Math.abs(dy) : Infinity;
  const scale = Math.min(scaleX, scaleY);
  return [zoneCenterX(z) + dx * scale, zoneCenterY(z) + dy * scale];
}

// ── 컴포넌트 ──────────────────────────────────────────────────────────────

export default function PlantMapPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const svgRef = useRef<SVGSVGElement>(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0, px: 0, py: 0 });

  const [selectedZone, setSelectedZone] = useState<Zone | null>(null);
  const [draggingZone, setDraggingZone] = useState<Zone | null>(null);
  const dragOffset = useRef({ x: 0, y: 0 });

  const [routeMode, setRouteMode] = useState(false);
  const [routeFrom, setRouteFrom] = useState<Zone | null>(null);

  const [editingZone, setEditingZone] = useState<Partial<Zone> | null>(null);
  const [editingRoute, setEditingRoute] = useState<Partial<Route> | null>(null);
  const [showPanel, setShowPanel] = useState<'zone' | 'route' | null>(null);

  // ── 데이터 ───────────────────────────────────────────────────────────

  const { data: zones = [] } = useQuery<Zone[]>({
    queryKey: ['logistics-zones'],
    queryFn: async () => (await apiClient.get('/logistics/plant/zones')).data,
  });
  const { data: routes = [] } = useQuery<Route[]>({
    queryKey: ['logistics-routes'],
    queryFn: async () => (await apiClient.get('/logistics/plant/routes')).data,
  });

  const zoneMap = new Map(zones.map(z => [z.id!, z]));

  const saveZoneMut = useMutation({
    mutationFn: (data: Partial<Zone>) => apiClient.post('/logistics/plant/zones', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['logistics-zones'] }); setShowPanel(null); },
  });
  const deleteZoneMut = useMutation({
    mutationFn: (id: number) => apiClient.delete(`/logistics/plant/zones/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['logistics-zones'] }); qc.invalidateQueries({ queryKey: ['logistics-routes'] }); setSelectedZone(null); },
  });
  const moveZoneMut = useMutation({
    mutationFn: (z: Zone) => apiClient.post('/logistics/plant/zones', z),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['logistics-zones'] }),
  });
  const saveRouteMut = useMutation({
    mutationFn: (data: Partial<Route>) => apiClient.post('/logistics/plant/routes', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['logistics-routes'] }); setShowPanel(null); setRouteMode(false); setRouteFrom(null); },
  });
  const deleteRouteMut = useMutation({
    mutationFn: (id: number) => apiClient.delete(`/logistics/plant/routes/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['logistics-routes'] }),
  });

  // ── SVG 좌표 변환 ─────────────────────────────────────────────────────

  const svgPoint = (e: React.MouseEvent): { x: number; y: number } => {
    const rect = svgRef.current!.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left - pan.x) / zoom,
      y: (e.clientY - rect.top - pan.y) / zoom,
    };
  };

  // ── 드래그 이동 ───────────────────────────────────────────────────────

  const onZoneMouseDown = (e: React.MouseEvent, zone: Zone) => {
    e.stopPropagation();
    if (routeMode) {
      if (!routeFrom) {
        setRouteFrom(zone);
      } else if (routeFrom.id !== zone.id) {
        setEditingRoute({
          from_zone_id: routeFrom.id,
          to_zone_id: zone.id,
          route_type: 'forklift',
          distance_m: 0,
          duration_sec: 0,
          is_bidirectional: true,
        });
        setShowPanel('route');
      }
      return;
    }
    setSelectedZone(zone);
    const pt = svgPoint(e);
    dragOffset.current = { x: pt.x - zone.x, y: pt.y - zone.y };
    setDraggingZone(zone);
  };

  const onSvgMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({ x: e.clientX - panStart.current.px, y: e.clientY - panStart.current.py });
      return;
    }
    if (!draggingZone) return;
    const pt = svgPoint(e);
    const nx = Math.max(0, Math.min(CANVAS_W - draggingZone.width, pt.x - dragOffset.current.x));
    const ny = Math.max(0, Math.min(CANVAS_H - draggingZone.height, pt.y - dragOffset.current.y));
    setDraggingZone({ ...draggingZone, x: nx, y: ny });
  };

  const onSvgMouseUp = (e: React.MouseEvent) => {
    setIsPanning(false);
    if (draggingZone) {
      moveZoneMut.mutate(draggingZone);
      setDraggingZone(null);
    }
  };

  const onSvgMouseDown = (e: React.MouseEvent) => {
    if (e.target === svgRef.current || (e.target as SVGElement).tagName === 'rect' && (e.target as SVGElement).getAttribute('data-canvas') === 'bg') {
      setSelectedZone(null);
      if (e.button === 1 || (e.button === 0 && e.altKey)) {
        setIsPanning(true);
        panStart.current = { x: 0, y: 0, px: e.clientX - pan.x, py: e.clientY - pan.y };
      }
    }
  };

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom(z => Math.max(0.3, Math.min(3, z * delta)));
  };

  // ── 구역 표시 (드래그 중이면 드래그 상태 우선) ────────────────────────

  const displayZones = zones.map(z => (draggingZone?.id === z.id ? draggingZone : z));

  // ── 렌더 ─────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-full gap-0">
      {/* 툴바 */}
      <div className="bg-white border-b px-4 py-2 flex items-center gap-3 shrink-0">
        <button onClick={() => navigate('/logistics')} className="flex items-center gap-1 text-xs text-gray-500 hover:text-blue-600">
          <ChevronLeft size={14} /> 물류 현황
        </button>
        <span className="text-gray-300">|</span>
        <span className="font-bold text-gray-800">공장 내 물류망 편집기</span>
        <div className="flex-1" />

        <button onClick={() => { setEditingZone({ zone_type: 'storage', color: '#8b5cf6', width: 120, height: 80, x: 50, y: 50 }); setShowPanel('zone'); }}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-700">
          <Plus size={14} /> 구역 추가
        </button>
        <button onClick={() => { setRouteMode(r => !r); setRouteFrom(null); }}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border ${routeMode ? 'bg-orange-500 text-white border-orange-500' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'}`}>
          <ArrowRight size={14} /> {routeMode ? (routeFrom ? '목적지 선택...' : '출발지 선택...') : '경로 추가'}
        </button>
        <div className="flex items-center gap-1 ml-2">
          <button onClick={() => setZoom(z => Math.min(3, z * 1.2))} className="p-1.5 rounded hover:bg-gray-100"><ZoomIn size={16} /></button>
          <span className="text-xs text-gray-500 w-12 text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom(z => Math.max(0.3, z * 0.83))} className="p-1.5 rounded hover:bg-gray-100"><ZoomOut size={16} /></button>
          <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className="p-1.5 rounded hover:bg-gray-100"><RotateCcw size={14} /></button>
        </div>
      </div>

      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* SVG 캔버스 */}
        <div className="flex-1 overflow-hidden bg-gray-100 relative select-none">
          <svg
            ref={svgRef}
            width="100%" height="100%"
            onMouseDown={onSvgMouseDown}
            onMouseMove={onSvgMouseMove}
            onMouseUp={onSvgMouseUp}
            onMouseLeave={onSvgMouseUp}
            onWheel={onWheel}
            style={{ cursor: isPanning ? 'grabbing' : routeMode ? 'crosshair' : 'default' }}
          >
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"
                patternTransform={`translate(${pan.x},${pan.y}) scale(${zoom})`}>
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#e5e7eb" strokeWidth="0.5" />
              </pattern>
              <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                <path d="M0,0 L0,6 L8,3 z" fill="#6b7280" />
              </marker>
              <marker id="arrow-blue" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                <path d="M0,0 L0,6 L8,3 z" fill="#3b82f6" />
              </marker>
            </defs>

            {/* 배경 그리드 */}
            <rect width="100%" height="100%" fill="url(#grid)" data-canvas="bg" />

            <g transform={`translate(${pan.x},${pan.y}) scale(${zoom})`}>
              {/* 캔버스 배경 */}
              <rect x={0} y={0} width={CANVAS_W} height={CANVAS_H}
                fill="white" stroke="#d1d5db" strokeWidth="1" rx="4" />

              {/* 경로 */}
              {routes.map(r => {
                const fz = zoneMap.get(r.from_zone_id);
                const tz = zoneMap.get(r.to_zone_id);
                if (!fz || !tz) return null;
                const fcx = zoneCenterX(fz), fcy = zoneCenterY(fz);
                const tcx = zoneCenterX(tz), tcy = zoneCenterY(tz);
                const [x1, y1] = edgePoint(fz, tcx, tcy);
                const [x2, y2] = edgePoint(tz, fcx, fcy);
                const dash = getRouteDash(r.route_type);
                return (
                  <g key={r.id} className="group">
                    <line x1={x1} y1={y1} x2={x2} y2={y2}
                      stroke="#6b7280" strokeWidth="2"
                      strokeDasharray={dash || undefined}
                      markerEnd="url(#arrow)"
                      markerStart={r.is_bidirectional ? "url(#arrow-blue)" : undefined}
                    />
                    {r.label && (
                      <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 6}
                        textAnchor="middle" fontSize="10" fill="#374151" fontWeight="bold">
                        {r.label}
                      </text>
                    )}
                    {r.distance_m > 0 && (
                      <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 + 14}
                        textAnchor="middle" fontSize="9" fill="#6b7280">
                        {r.distance_m}m
                        {r.duration_sec > 0 ? ` / ${r.duration_sec}s` : ''}
                      </text>
                    )}
                    {/* 삭제 히트박스 */}
                    <line x1={x1} y1={y1} x2={x2} y2={y2}
                      stroke="transparent" strokeWidth="12"
                      style={{ cursor: 'pointer' }}
                      onClick={() => { if (window.confirm('이 경로를 삭제하시겠습니까?')) deleteRouteMut.mutate(r.id!); }}
                    />
                  </g>
                );
              })}

              {/* 구역 */}
              {displayZones.map(z => {
                const isSelected = selectedZone?.id === z.id;
                const isRouteFrom = routeFrom?.id === z.id;
                const color = z.color || getZoneColor(z.zone_type);
                return (
                  <g key={z.id} onMouseDown={e => onZoneMouseDown(e, z)} style={{ cursor: 'pointer' }}>
                    <rect x={z.x} y={z.y} width={z.width} height={z.height}
                      rx="6" ry="6"
                      fill={color + '33'}
                      stroke={isRouteFrom ? '#f59e0b' : isSelected ? '#1d4ed8' : color}
                      strokeWidth={isSelected || isRouteFrom ? 3 : 2}
                    />
                    <text x={z.x + z.width / 2} y={z.y + z.height / 2 - 6}
                      textAnchor="middle" fontSize="12" fontWeight="bold" fill="#1f2937">
                      {z.name.length > 14 ? z.name.slice(0, 13) + '…' : z.name}
                    </text>
                    <text x={z.x + z.width / 2} y={z.y + z.height / 2 + 10}
                      textAnchor="middle" fontSize="9" fill="#6b7280">
                      {ZONE_TYPES.find(t => t.value === z.zone_type)?.label ?? z.zone_type}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>

          {/* 범례 */}
          <div className="absolute bottom-3 left-3 bg-white rounded-xl border shadow-sm px-3 py-2 text-[10px] space-y-1">
            {ZONE_TYPES.map(t => (
              <div key={t.value} className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded" style={{ background: t.color + '66', border: `1.5px solid ${t.color}` }} />
                <span className="text-gray-600">{t.label}</span>
              </div>
            ))}
            <div className="border-t pt-1 mt-1 space-y-0.5">
              {ROUTE_TYPES.map(r => (
                <div key={r.value} className="flex items-center gap-1.5">
                  <svg width="20" height="6">
                    <line x1="0" y1="3" x2="20" y2="3" stroke="#6b7280" strokeWidth="1.5"
                      strokeDasharray={r.dash || undefined} />
                  </svg>
                  <span className="text-gray-600">{r.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 우측 속성 패널 */}
        {selectedZone && !routeMode && !showPanel && (
          <div className="w-56 bg-white border-l flex flex-col shrink-0">
            <div className="px-4 py-3 border-b font-bold text-sm text-gray-700">구역 정보</div>
            <div className="p-4 space-y-3 flex-1 text-xs">
              <div><span className="text-gray-400">이름</span><div className="font-bold text-gray-800 mt-0.5">{selectedZone.name}</div></div>
              <div><span className="text-gray-400">유형</span><div className="mt-0.5">{ZONE_TYPES.find(t => t.value === selectedZone.zone_type)?.label}</div></div>
              <div><span className="text-gray-400">크기</span><div className="mt-0.5">{selectedZone.width} × {selectedZone.height}</div></div>
              {selectedZone.description && <div><span className="text-gray-400">설명</span><div className="mt-0.5">{selectedZone.description}</div></div>}
            </div>
            <div className="p-4 space-y-2 border-t">
              <button onClick={() => { setEditingZone({ ...selectedZone }); setShowPanel('zone'); }}
                className="w-full py-1.5 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-1">
                <Save size={12} /> 편집
              </button>
              <button onClick={() => { if (window.confirm('이 구역을 삭제하시겠습니까?')) deleteZoneMut.mutate(selectedZone.id!); }}
                className="w-full py-1.5 text-xs bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 flex items-center justify-center gap-1">
                <Trash2 size={12} /> 삭제
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 구역 편집 모달 */}
      {showPanel === 'zone' && editingZone && (
        <ZoneModal
          zone={editingZone}
          onChange={setEditingZone}
          onSave={() => saveZoneMut.mutate(editingZone)}
          onClose={() => setShowPanel(null)}
        />
      )}

      {/* 경로 편집 모달 */}
      {showPanel === 'route' && editingRoute && (
        <RouteModal
          route={editingRoute}
          fromZone={zoneMap.get(editingRoute.from_zone_id!)}
          toZone={zoneMap.get(editingRoute.to_zone_id!)}
          onChange={setEditingRoute}
          onSave={() => saveRouteMut.mutate(editingRoute)}
          onClose={() => { setShowPanel(null); setRouteMode(false); setRouteFrom(null); }}
        />
      )}
    </div>
  );
}

// ── 구역 편집 모달 ─────────────────────────────────────────────────────────

function ZoneModal({ zone, onChange, onSave, onClose }: {
  zone: Partial<Zone>;
  onChange: (z: Partial<Zone>) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-2xl w-96 p-6 space-y-4">
        <div className="font-bold text-lg text-gray-800">{zone.id ? '구역 편집' : '구역 추가'}</div>

        <div className="space-y-3 text-sm">
          <label className="block">
            <span className="text-xs font-bold text-gray-500 uppercase">구역명</span>
            <input className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              value={zone.name || ''} onChange={e => onChange({ ...zone, name: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-gray-500 uppercase">유형</span>
            <select className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              value={zone.zone_type || 'storage'}
              onChange={e => {
                const color = ZONE_TYPES.find(t => t.value === e.target.value)?.color ?? '#94a3b8';
                onChange({ ...zone, zone_type: e.target.value, color });
              }}>
              {ZONE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label>
              <span className="text-xs font-bold text-gray-500 uppercase">너비(px)</span>
              <input type="number" className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                value={zone.width || 120} onChange={e => onChange({ ...zone, width: Number(e.target.value) })} />
            </label>
            <label>
              <span className="text-xs font-bold text-gray-500 uppercase">높이(px)</span>
              <input type="number" className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                value={zone.height || 80} onChange={e => onChange({ ...zone, height: Number(e.target.value) })} />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-bold text-gray-500 uppercase">설명</span>
            <textarea className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none" rows={2}
              value={zone.description || ''} onChange={e => onChange({ ...zone, description: e.target.value })} />
          </label>
        </div>

        <div className="flex gap-2 pt-2">
          <button onClick={onClose} className="flex-1 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">취소</button>
          <button onClick={onSave} disabled={!zone.name}
            className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 disabled:opacity-50">
            저장
          </button>
        </div>
      </div>
    </div>
  );
}

// ── 경로 편집 모달 ─────────────────────────────────────────────────────────

function RouteModal({ route, fromZone, toZone, onChange, onSave, onClose }: {
  route: Partial<Route>;
  fromZone?: Zone;
  toZone?: Zone;
  onChange: (r: Partial<Route>) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-2xl w-96 p-6 space-y-4">
        <div className="font-bold text-lg text-gray-800">경로 추가</div>
        <div className="flex items-center gap-2 text-sm bg-gray-50 rounded-lg px-3 py-2">
          <span className="font-bold text-blue-700">{fromZone?.name ?? '?'}</span>
          <ArrowRight size={14} className="text-gray-400" />
          <span className="font-bold text-green-700">{toZone?.name ?? '?'}</span>
        </div>

        <div className="space-y-3 text-sm">
          <label className="block">
            <span className="text-xs font-bold text-gray-500 uppercase">이동 수단</span>
            <select className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              value={route.route_type || 'forklift'}
              onChange={e => onChange({ ...route, route_type: e.target.value })}>
              {ROUTE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-bold text-gray-500 uppercase">경로명 (선택)</span>
            <input className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              value={route.label || ''} onChange={e => onChange({ ...route, label: e.target.value })} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label>
              <span className="text-xs font-bold text-gray-500 uppercase">거리(m)</span>
              <input type="number" className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                value={route.distance_m || 0} onChange={e => onChange({ ...route, distance_m: Number(e.target.value) })} />
            </label>
            <label>
              <span className="text-xs font-bold text-gray-500 uppercase">소요시간(초)</span>
              <input type="number" className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                value={route.duration_sec || 0} onChange={e => onChange({ ...route, duration_sec: Number(e.target.value) })} />
            </label>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={route.is_bidirectional ?? true}
              onChange={e => onChange({ ...route, is_bidirectional: e.target.checked })}
              className="rounded border-gray-300 text-blue-600" />
            <span className="text-sm text-gray-700">양방향 경로</span>
          </label>
        </div>

        <div className="flex gap-2 pt-2">
          <button onClick={onClose} className="flex-1 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">취소</button>
          <button onClick={onSave}
            className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700">
            저장
          </button>
        </div>
      </div>
    </div>
  );
}
