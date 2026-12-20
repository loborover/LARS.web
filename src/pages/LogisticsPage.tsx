import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { Factory, MapPin, Truck, AlertCircle, Clock, BarChart3, Route } from 'lucide-react';
import React from 'react';

export default function LogisticsPage() {
  const navigate = useNavigate();

  const { data: suppliers = [] } = useQuery({
    queryKey: ['logistics-suppliers'],
    queryFn: async () => (await apiClient.get('/logistics/suppliers')).data,
  });
  const { data: zones = [] } = useQuery({
    queryKey: ['logistics-zones'],
    queryFn: async () => (await apiClient.get('/logistics/plant/zones')).data,
  });
  const { data: routes = [] } = useQuery({
    queryKey: ['logistics-routes'],
    queryFn: async () => (await apiClient.get('/logistics/plant/routes')).data,
  });
  const { data: mapConfig } = useQuery({
    queryKey: ['logistics-config'],
    queryFn: async () => (await apiClient.get('/logistics/config')).data,
  });

  const avgLeadTime = suppliers.length
    ? (suppliers.reduce((s: number, v: any) => s + (v.lead_time_days || 0), 0) / suppliers.length).toFixed(1)
    : '-';
  const maxLeadTime = suppliers.length
    ? Math.max(...suppliers.map((v: any) => v.lead_time_days || 0)).toFixed(1)
    : '-';

  const cards = [
    {
      title: '공장 내 물류망',
      sub: `${zones.length}개 구역 · ${routes.length}개 경로`,
      icon: Factory,
      color: 'blue',
      route: '/logistics/plant',
      desc: '공장 내 구역 배치 및 내부 물류 동선을 편집·시각화합니다.',
    },
    {
      title: '협력사 지도',
      sub: `${suppliers.length}개 협력사 등록`,
      icon: MapPin,
      color: 'green',
      route: '/logistics/suppliers',
      desc: '협력사 위치 핀 · 이동거리 · 예상 리드타임을 네이버 지도로 확인합니다.',
    },
    {
      title: '물류 이동이력',
      sub: '용기 단위 이동 기록 · 구간 소요시간',
      icon: Route,
      color: 'purple',
      route: '/logistics/tracking',
      desc: '대차·박스·Hand-Carry·Pallet 등 용기의 위치 간 이동을 기록하고 소요시간을 확인합니다.',
    },
  ];

  const stats = [
    { label: '등록 협력사', value: suppliers.length, icon: Truck, unit: '곳', color: 'text-blue-600' },
    { label: '평균 리드타임', value: avgLeadTime, icon: Clock, unit: '일', color: 'text-orange-500' },
    { label: '최대 리드타임', value: maxLeadTime, icon: AlertCircle, unit: '일', color: 'text-red-500' },
    { label: '공장 구역 수', value: zones.length, icon: BarChart3, unit: '개', color: 'text-purple-600' },
  ];

  const colorMap: Record<string, string> = {
    blue: 'bg-blue-50 border-blue-200 hover:border-blue-400 hover:bg-blue-100',
    green: 'bg-green-50 border-green-200 hover:border-green-400 hover:bg-green-100',
    purple: 'bg-purple-50 border-purple-200 hover:border-purple-400 hover:bg-purple-100',
  };
  const iconColorMap: Record<string, string> = {
    blue: 'bg-blue-600',
    green: 'bg-green-600',
    purple: 'bg-purple-600',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <span className="w-2 h-8 bg-indigo-600 rounded-full" />
          물류 현황
        </h1>
        {mapConfig && !mapConfig.configured && (
          <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            <AlertCircle size={14} />
            네이버 지도 API 키 미설정 — .env에 NAVER_MAP_CLIENT_ID / NAVER_MAP_CLIENT_SECRET 추가 필요
          </div>
        )}
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="bg-white rounded-xl border shadow-sm p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                <Icon size={20} className={s.color} />
              </div>
              <div>
                <div className="text-xs text-gray-400 font-medium">{s.label}</div>
                <div className="text-xl font-black text-gray-800">
                  {s.value} <span className="text-sm font-normal text-gray-500">{s.unit}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 서비스 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {cards.map(card => {
          const Icon = card.icon;
          return (
            <button
              key={card.route}
              onClick={() => navigate(card.route)}
              className={`text-left rounded-xl border-2 p-6 transition-all cursor-pointer ${colorMap[card.color]}`}
            >
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-xl ${iconColorMap[card.color]} flex items-center justify-center shrink-0`}>
                  <Icon size={24} className="text-white" />
                </div>
                <div className="flex-1">
                  <div className="text-lg font-bold text-gray-800">{card.title}</div>
                  <div className="text-xs text-gray-500 font-medium mt-0.5">{card.sub}</div>
                  <div className="text-sm text-gray-600 mt-2 leading-relaxed">{card.desc}</div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 리드타임 상위 협력사 */}
      {suppliers.length > 0 && (
        <div className="bg-white rounded-xl border shadow-sm">
          <div className="px-5 py-3 border-b flex items-center justify-between">
            <span className="font-bold text-gray-700 text-sm">리드타임 상위 협력사</span>
            <button
              onClick={() => navigate('/logistics/suppliers')}
              className="text-xs text-blue-600 hover:underline"
            >
              전체 보기 →
            </button>
          </div>
          <div className="divide-y">
            {[...suppliers]
              .sort((a: any, b: any) => b.lead_time_days - a.lead_time_days)
              .slice(0, 5)
              .map((s: any) => (
                <div key={s.id} className="px-5 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-gray-800">{s.vendor_name}</div>
                    <div className="text-xs text-gray-400 truncate max-w-[300px]">{s.address}</div>
                  </div>
                  <div className={`text-sm font-black px-3 py-1 rounded-full ${
                    s.lead_time_days >= 7 ? 'bg-red-100 text-red-600' :
                    s.lead_time_days >= 3 ? 'bg-orange-100 text-orange-600' :
                    'bg-green-100 text-green-600'
                  }`}>
                    {s.lead_time_days}일
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
