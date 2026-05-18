import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { MapPin, Plus, Trash2, Navigation, Clock, X, Search, ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import React from 'react';

declare global {
  interface Window { naver: any; }
}

interface Supplier {
  id: number;
  vendor_id: number | null;
  vendor_name: string;
  address: string;
  lat: number;
  lng: number;
  lead_time_days: number;
  contact: string | null;
  note: string | null;
}

function markerColor(days: number) {
  if (days >= 7) return '#ef4444';
  if (days >= 3) return '#f97316';
  return '#22c55e';
}

function markerHtml(name: string, days: number) {
  const c = markerColor(days);
  return `<div style="display:flex;flex-direction:column;align-items:center;cursor:pointer">` +
    `<div style="background:${c};color:#fff;border-radius:6px;padding:2px 7px;font-size:11px;font-weight:700;` +
    `white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.3);">${name} (${days}일)</div>` +
    `<div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${c};"></div>` +
    `</div>`;
}

export default function SupplierMapPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapObjRef = useRef<any>(null);
  const markersRef = useRef<Map<number, any>>(new Map());
  const polylineRef = useRef<any>(null);

  const [sdkReady, setSdkReady] = useState(false);
  const [selected, setSelected] = useState<Supplier | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<Partial<Supplier>>({});
  const [routeInfo, setRouteInfo] = useState<{ distance: string; duration: string } | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [geocodeQuery, setGeocodeQuery] = useState('');
  const [geocoding, setGeocoding] = useState(false);

  const { data: config } = useQuery({
    queryKey: ['logistics-config'],
    queryFn: async () => (await apiClient.get('/logistics/config')).data,
  });

  const { data: suppliers = [] } = useQuery<Supplier[]>({
    queryKey: ['logistics-suppliers'],
    queryFn: async () => (await apiClient.get('/logistics/suppliers')).data,
  });

  const saveMut = useMutation({
    mutationFn: (data: Partial<Supplier>) =>
      apiClient.post('/logistics/suppliers', data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['logistics-suppliers'] });
      setShowForm(false);
      setFormData({});
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => apiClient.delete(`/logistics/suppliers/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['logistics-suppliers'] });
      setSelected(null);
      setRouteInfo(null);
    },
  });

  // Load Naver Maps SDK
  useEffect(() => {
    if (!config?.client_id) return;
    if (window.naver?.maps) { setSdkReady(true); return; }
    const s = document.createElement('script');
    s.src = `https://openapi.map.naver.com/openapi/v3/maps.js?ncpClientId=${config.client_id}&submodules=geocoder`;
    s.async = true;
    s.onload = () => setSdkReady(true);
    document.head.appendChild(s);
    return () => { try { document.head.removeChild(s); } catch {} };
  }, [config?.client_id]);

  // Init map
  useEffect(() => {
    if (!sdkReady || !mapRef.current || mapObjRef.current) return;
    const lat = config?.plant_lat ?? 37.3595704;
    const lng = config?.plant_lng ?? 127.1052133;
    const center = new window.naver.maps.LatLng(lat, lng);
    mapObjRef.current = new window.naver.maps.Map(mapRef.current, {
      center,
      zoom: 11,
      mapTypeControl: true,
    });
    // Plant marker
    new window.naver.maps.Marker({
      position: center,
      map: mapObjRef.current,
      icon: {
        content: `<div style="background:#2563eb;color:#fff;border-radius:8px;padding:3px 10px;` +
          `font-size:12px;font-weight:700;box-shadow:0 2px 8px rgba(0,0,0,.3);">🏭 공장</div>`,
        anchor: new window.naver.maps.Point(32, 16),
      },
      zIndex: 100,
    });
  }, [sdkReady, config]);

  // Sync markers when supplier list changes
  useEffect(() => {
    if (!mapObjRef.current || !sdkReady) return;
    const naver = window.naver;
    const currentIds = new Set(suppliers.map(s => s.id));

    // Remove stale markers
    markersRef.current.forEach((marker, id) => {
      if (!currentIds.has(id)) {
        marker.setMap(null);
        markersRef.current.delete(id);
      }
    });

    // Add new markers
    suppliers.forEach(sup => {
      if (markersRef.current.has(sup.id)) return;
      const marker = new naver.maps.Marker({
        position: new naver.maps.LatLng(sup.lat, sup.lng),
        map: mapObjRef.current,
        icon: {
          content: markerHtml(sup.vendor_name, sup.lead_time_days),
          anchor: new naver.maps.Point(0, 26),
        },
      });
      naver.maps.Event.addListener(marker, 'click', () => {
        setSelected(sup);
        setRouteInfo(null);
        if (polylineRef.current) { polylineRef.current.setMap(null); polylineRef.current = null; }
      });
      markersRef.current.set(sup.id, marker);
    });
  }, [suppliers, sdkReady]);

  const clearRoute = () => {
    if (polylineRef.current) { polylineRef.current.setMap(null); polylineRef.current = null; }
  };

  const handleGeocode = async () => {
    if (!geocodeQuery.trim()) return;
    setGeocoding(true);
    try {
      const res = await apiClient.get('/logistics/geocode', { params: { query: geocodeQuery } });
      const item = res.data?.addresses?.[0];
      if (!item) { alert('주소를 찾을 수 없습니다.'); return; }
      const lat = parseFloat(item.y);
      const lng = parseFloat(item.x);
      setFormData({ address: geocodeQuery, lat, lng, lead_time_days: 1 });
      mapObjRef.current?.setCenter(new window.naver.maps.LatLng(lat, lng));
      mapObjRef.current?.setZoom(14);
      setShowForm(true);
    } catch {
      alert('지오코딩 오류가 발생했습니다.');
    } finally {
      setGeocoding(false);
    }
  };

  const handleRoute = async (sup: Supplier) => {
    if (!config?.plant_lat) return;
    setLoadingRoute(true);
    clearRoute();
    try {
      const res = await apiClient.get('/logistics/directions', {
        params: {
          start_lng: config.plant_lng,
          start_lat: config.plant_lat,
          goal_lng: sup.lng,
          goal_lat: sup.lat,
        },
      });
      const routeData = res.data?.route;
      const path_data = routeData?.trafast?.[0] ?? routeData?.tracomfort?.[0] ?? routeData?.traoptimal?.[0];
      if (!path_data) { alert('경로를 찾을 수 없습니다.'); return; }
      const summary = path_data.summary;
      const naver = window.naver;
      const pathLatLng = path_data.path.map(([plng, plat]: [number, number]) =>
        new naver.maps.LatLng(plat, plng)
      );
      polylineRef.current = new naver.maps.Polyline({
        path: pathLatLng,
        map: mapObjRef.current,
        strokeColor: '#2563eb',
        strokeWeight: 5,
        strokeOpacity: 0.8,
      });
      mapObjRef.current?.fitBounds(polylineRef.current.getBounds(), { padding: 60 });
      const km = (summary.distance / 1000).toFixed(1);
      const min = Math.round(summary.duration / 1000 / 60);
      setRouteInfo({ distance: `${km} km`, duration: `약 ${min}분` });
    } catch {
      alert('경로 조회 중 오류가 발생했습니다.');
    } finally {
      setLoadingRoute(false);
    }
  };

  const handleSupplierClick = (sup: Supplier) => {
    setSelected(sup);
    setRouteInfo(null);
    clearRoute();
    if (mapObjRef.current) {
      mapObjRef.current.setCenter(new window.naver.maps.LatLng(sup.lat, sup.lng));
      mapObjRef.current.setZoom(14);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] -m-4 md:-m-6">
      {/* Top bar */}
      <div className="bg-white border-b px-4 py-2 flex items-center gap-3 shrink-0 shadow-sm">
        <button onClick={() => navigate('/logistics')} className="text-gray-400 hover:text-gray-700 p-1 rounded">
          <ChevronLeft size={20} />
        </button>
        <MapPin size={18} className="text-green-600" />
        <span className="font-bold text-gray-800">협력사 지도</span>
        {!config?.configured && (
          <span className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-md px-2 py-1">
            ⚠ Naver API 키 미설정
          </span>
        )}
        <div className="flex-1" />
        <div className="flex items-center gap-2">
          <input
            value={geocodeQuery}
            onChange={e => setGeocodeQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleGeocode()}
            placeholder="주소 검색 후 협력사 등록..."
            className="border rounded-lg px-3 py-1.5 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-green-400"
          />
          <button
            onClick={handleGeocode}
            disabled={geocoding || !config?.configured}
            className="bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-green-700 disabled:opacity-50 flex items-center gap-1"
          >
            <Search size={14} />
            {geocoding ? '검색 중...' : '검색'}
          </button>
          <button
            onClick={() => { setFormData({ lead_time_days: 1 }); setShowForm(true); }}
            className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-1"
          >
            <Plus size={14} /> 직접 등록
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 min-h-0">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r flex flex-col shrink-0 overflow-hidden">
          <div className="px-3 py-2 border-b text-xs font-bold text-gray-400 uppercase tracking-wide">
            협력사 ({suppliers.length})
          </div>
          <div className="flex-1 overflow-y-auto divide-y">
            {suppliers.length === 0 ? (
              <div className="p-6 text-center text-sm text-gray-400">
                등록된 협력사가 없습니다.<br />
                <span className="text-xs">주소 검색 또는 직접 등록 버튼을 사용하세요.</span>
              </div>
            ) : (
              [...suppliers]
                .sort((a, b) => b.lead_time_days - a.lead_time_days)
                .map(sup => {
                  const isSelected = selected?.id === sup.id;
                  const textColor = sup.lead_time_days >= 7
                    ? 'text-red-600 bg-red-50'
                    : sup.lead_time_days >= 3
                    ? 'text-orange-600 bg-orange-50'
                    : 'text-green-600 bg-green-50';
                  return (
                    <button
                      key={sup.id}
                      onClick={() => handleSupplierClick(sup)}
                      className={`w-full text-left px-3 py-2.5 hover:bg-gray-50 transition-colors ${
                        isSelected ? 'bg-blue-50 border-l-2 border-blue-500' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-sm font-semibold text-gray-800 truncate">{sup.vendor_name}</span>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full shrink-0 ${textColor}`}>
                          {sup.lead_time_days}일
                        </span>
                      </div>
                      <div className="text-xs text-gray-400 truncate mt-0.5">{sup.address}</div>
                    </button>
                  );
                })
            )}
          </div>

          {/* Legend */}
          <div className="border-t p-3 space-y-1.5">
            <div className="text-xs font-bold text-gray-400 mb-1">리드타임 범례</div>
            {[
              { dot: 'bg-green-500', label: '3일 미만 — 양호' },
              { dot: 'bg-orange-500', label: '3~7일 — 주의' },
              { dot: 'bg-red-500', label: '7일 이상 — 위험' },
            ].map(l => (
              <div key={l.label} className="flex items-center gap-2 text-xs text-gray-600">
                <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${l.dot}`} />
                {l.label}
              </div>
            ))}
          </div>
        </aside>

        {/* Map area */}
        <div className="flex-1 relative bg-gray-200">
          {!config?.configured && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-100 z-10">
              <div className="text-center p-8 bg-white rounded-xl border shadow-sm max-w-sm">
                <MapPin size={40} className="text-gray-300 mx-auto mb-3" />
                <div className="font-bold text-gray-700 mb-2">네이버 지도 API 키 미설정</div>
                <div className="text-xs text-gray-400 leading-relaxed">
                  backend/.env 파일에 다음 항목을 설정하세요:<br />
                  <code className="bg-gray-100 px-1 py-0.5 rounded text-gray-600 text-[11px]">
                    NAVER_MAP_CLIENT_ID=your_client_id<br />
                    NAVER_MAP_CLIENT_SECRET=your_secret
                  </code><br /><br />
                  네이버 클라우드 플랫폼(console.ncloud.com)에서 발급 가능합니다.
                </div>
              </div>
            </div>
          )}

          <div ref={mapRef} className="w-full h-full" />

          {/* Selected supplier info panel */}
          {selected && (
            <div className="absolute top-3 right-3 bg-white rounded-xl border shadow-xl p-4 w-72 z-20">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0 pr-2">
                  <div className="font-bold text-gray-800 truncate">{selected.vendor_name}</div>
                  <div className="text-xs text-gray-400 mt-0.5 truncate">{selected.address}</div>
                </div>
                <button
                  onClick={() => { setSelected(null); setRouteInfo(null); clearRoute(); }}
                  className="text-gray-400 hover:text-gray-700 shrink-0"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex items-center gap-2 mb-3">
                <Clock size={13} className="text-gray-400" />
                <span className="text-sm text-gray-600">리드타임:</span>
                <span className={`text-sm font-black ${
                  selected.lead_time_days >= 7 ? 'text-red-600' :
                  selected.lead_time_days >= 3 ? 'text-orange-600' : 'text-green-600'
                }`}>
                  {selected.lead_time_days}일
                </span>
              </div>

              {selected.contact && (
                <div className="text-xs text-gray-500 mb-1">연락처: {selected.contact}</div>
              )}
              {selected.note && (
                <div className="text-xs text-gray-400 italic mb-2">{selected.note}</div>
              )}

              {routeInfo && (
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-2.5 mb-3">
                  <div className="text-xs font-bold text-blue-700 mb-1">공장 → 협력사 경로</div>
                  <div className="text-xs text-blue-600">거리: <span className="font-semibold">{routeInfo.distance}</span></div>
                  <div className="text-xs text-blue-600">예상시간: <span className="font-semibold">{routeInfo.duration}</span></div>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => handleRoute(selected)}
                  disabled={loadingRoute || !config?.configured}
                  className="flex-1 bg-blue-600 text-white rounded-lg py-1.5 text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-1"
                >
                  <Navigation size={12} />
                  {loadingRoute ? '조회 중...' : '경로 보기'}
                </button>
                <button
                  onClick={() => { setFormData({ ...selected }); setShowForm(true); }}
                  className="px-3 py-1.5 border rounded-lg text-xs font-semibold hover:bg-gray-50 text-gray-700"
                >
                  편집
                </button>
                <button
                  onClick={() => {
                    if (confirm(`"${selected.vendor_name}"을(를) 삭제하시겠습니까?`)) {
                      deleteMut.mutate(selected.id);
                    }
                  }}
                  className="px-2.5 py-1.5 border border-red-200 text-red-500 rounded-lg hover:bg-red-50"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bold text-gray-800 text-lg">
                {formData.id ? '협력사 수정' : '협력사 등록'}
              </h2>
              <button onClick={() => { setShowForm(false); setFormData({}); }} className="text-gray-400 hover:text-gray-700">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3">
              {([
                { key: 'vendor_name', label: '협력사명', required: true, placeholder: '예) 삼성SDI' },
                { key: 'address', label: '주소', required: true, placeholder: '예) 경기도 화성시...' },
                { key: 'lead_time_days', label: '리드타임 (일)', required: true, type: 'number', placeholder: '1' },
                { key: 'lat', label: '위도', required: true, type: 'number', placeholder: '37.xxxx' },
                { key: 'lng', label: '경도', required: true, type: 'number', placeholder: '127.xxxx' },
                { key: 'contact', label: '담당자 연락처', placeholder: '010-xxxx-xxxx' },
                { key: 'note', label: '비고', placeholder: '추가 정보' },
              ] as { key: string; label: string; required?: boolean; type?: string; placeholder: string }[]).map(f => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    {f.label}
                    {f.required && <span className="text-red-500 ml-0.5">*</span>}
                  </label>
                  <input
                    type={f.type ?? 'text'}
                    step={f.type === 'number' ? 'any' : undefined}
                    placeholder={f.placeholder}
                    value={(formData as any)[f.key] ?? ''}
                    onChange={e => setFormData(prev => ({
                      ...prev,
                      [f.key]: f.type === 'number'
                        ? (e.target.value === '' ? '' : parseFloat(e.target.value))
                        : e.target.value,
                    }))}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-5">
              <button
                onClick={() => saveMut.mutate(formData)}
                disabled={saveMut.isPending || !formData.vendor_name || !formData.address}
                className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-semibold text-sm hover:bg-blue-700 disabled:opacity-50"
              >
                {saveMut.isPending ? '저장 중...' : '저장'}
              </button>
              <button
                onClick={() => { setShowForm(false); setFormData({}); }}
                className="px-5 py-2 border rounded-lg text-sm hover:bg-gray-50 text-gray-700"
              >
                취소
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
