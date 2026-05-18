import { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import qs from 'qs';
import { apiClient } from '../api/client';
import { TutorialBox } from '../components/TutorialBox';
import { PSIMatrixV2 } from '../components/psi/PSIMatrixV2';
import { PSIRecordsTab } from '../components/psi/PSIRecordsTab';
import { MultiSelectCombobox } from '../components/MultiSelectCombobox';
import { Grid3x3, ClipboardList } from 'lucide-react';
import React from 'react';

type ViewMode = 'matrix' | 'records';

const DAYS_OPTIONS = [7, 14, 30];

export default function PSIPage() {
  const [viewMode, setViewMode] = useState<ViewMode>('matrix');
  const [dateFrom, setDateFrom] = useState(new Date().toISOString().split('T')[0]);
  const [days, setDays] = useState(7);
  const [expeditorId, setExpeditorId] = useState<string>('all');
  const [supplyType, setSupplyType] = useState<string>('all');
  const [lineFilter, setLineFilter] = useState<string[]>([]);
  const [modelFilter, setModelFilter] = useState<string[]>([]);
  const [woFilter, setWoFilter] = useState<string[]>([]);

  // 담당자 목록 (admin API)
  const { data: users = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => (await apiClient.get('/admin/users')).data,
  });

  // PSI 필터 선택지 (Line / Model.Suffix / WorkOrder)
  const { data: filterOptions = { lines: [], models: [], work_orders: [] } } = useQuery({
    queryKey: ['psi-filter-options'],
    queryFn: async () => (await apiClient.get('/psi/filter-options')).data,
    staleTime: 30_000,
  });

  // PSI Matrix V2
  const { data: matrix, isLoading, refetch: refetchMatrix } = useQuery({
    queryKey: ['psi-matrix-v2', dateFrom, days, expeditorId, supplyType, lineFilter, modelFilter, woFilter],
    queryFn: async () => {
      const params: Record<string, any> = { date_from: dateFrom, days };
      if (expeditorId !== 'all') params.expeditor_user_id = expeditorId;
      if (supplyType !== 'all') params.supply_type = supplyType;
      if (lineFilter.length > 0) params.line_codes = lineFilter;
      if (modelFilter.length > 0) params.model_numbers = modelFilter;
      if (woFilter.length > 0) params.wo_numbers = woFilter;
      const res = await apiClient.get('/psi/matrix-v2', {
        params,
        paramsSerializer: (p) => qs.stringify(p, { arrayFormat: 'repeat' }),
      });
      return res.data;
    },
    enabled: viewMode === 'matrix',
    staleTime: 10_000,
    placeholderData: keepPreviousData,
  });

  return (
    <div className="flex flex-col h-full">
      {/* ── 헤더 ────────────────────────────────────────── */}
      <div className="sticky top-0 z-20 bg-gray-50 pb-3 space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <span className="w-2 h-8 bg-blue-600 rounded-full" />
            PSI (수급현황)
          </h1>

          {/* 뷰 탭 */}
          <div className="flex rounded-lg overflow-hidden border text-sm font-bold shadow-sm">
            <button
              onClick={() => setViewMode('matrix')}
              className={`flex items-center gap-1.5 px-4 py-1.5 transition-colors ${viewMode === 'matrix' ? 'bg-blue-600 text-white' : 'bg-white text-gray-500 hover:bg-gray-50'}`}
            >
              <Grid3x3 size={14} /> 소요량 매트릭스
            </button>
            <button
              onClick={() => setViewMode('records')}
              className={`flex items-center gap-1.5 px-4 py-1.5 transition-colors ${viewMode === 'records' ? 'bg-blue-600 text-white' : 'bg-white text-gray-500 hover:bg-gray-50'}`}
            >
              <ClipboardList size={14} /> 입고/불량 기록
            </button>
          </div>
        </div>

        <TutorialBox pageKey="psi">
          <b>소요량 매트릭스</b>: 품번별 일일 소요·입고·불량·재고잔량을 4행 블록으로 표시.
          입고/불량 셀 클릭 → 직접 입력. 재고 열 클릭 → 초기 재고 수정.
        </TutorialBox>

        {/* 필터 (matrix 탭만) */}
        {viewMode === 'matrix' && (
          <div className="bg-white rounded-xl border shadow-sm px-4 py-3 flex flex-wrap items-center gap-4">
            {/* 기준일 */}
            <div className="space-y-1">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider">기준일 (D+0)</label>
              <input
                type="date" value={dateFrom}
                onChange={e => setDateFrom(e.target.value)}
                className="h-8 rounded-md border px-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* 표시 일수 */}
            <div className="space-y-1">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider">표시 일수</label>
              <div className="flex gap-1">
                {DAYS_OPTIONS.map(d => (
                  <button
                    key={d}
                    onClick={() => setDays(d)}
                    className={`px-3 h-8 rounded-md text-xs font-bold border transition-colors ${days === d ? 'bg-blue-600 text-white border-blue-600 shadow-inner' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'}`}
                  >
                    {d}일
                  </button>
                ))}
              </div>
            </div>

            {/* Expeditor 필터 */}
            <div className="space-y-1">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider">담당자 (Expeditor)</label>
              <select
                value={expeditorId}
                onChange={e => setExpeditorId(e.target.value)}
                className="h-8 rounded-md border px-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">전체</option>
                {users.map((u: any) => (
                  <option key={u.id} value={String(u.id)}>{u.display_name}</option>
                ))}
              </select>
            </div>

            {/* Supply Type 필터 */}
            <div className="space-y-1">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Supply Type</label>
              <select
                value={supplyType}
                onChange={e => setSupplyType(e.target.value)}
                className="h-8 rounded-md border px-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">전체</option>
                <option value="Assembly Pull">Assembly Pull</option>
                <option value="Phantom">Phantom</option>
                <option value="Supplier">Supplier</option>
              </select>
            </div>

            {/* 다중 선택 필터 */}
            <MultiSelectCombobox
              label="Line"
              options={filterOptions.lines}
              selected={lineFilter}
              onChange={setLineFilter}
              placeholder="전체 라인"
            />
            <MultiSelectCombobox
              label="Model.Suffix"
              options={filterOptions.models}
              selected={modelFilter}
              onChange={setModelFilter}
              placeholder="전체 모델"
            />
            <MultiSelectCombobox
              label="Work Order"
              options={filterOptions.work_orders}
              selected={woFilter}
              onChange={setWoFilter}
              placeholder="전체 W/O"
            />

            {/* 요약 */}
            {matrix && (
              <span className="text-xs text-gray-400 self-end mb-0.5 ml-auto">
                {matrix.rows.length}개 품번 × {matrix.date_columns.length}일
              </span>
            )}
          </div>
        )}
      </div>

      {/* ── 콘텐츠 ───────────────────────────────────────── */}
      <div className="flex-1 min-h-0 mt-2">
        {viewMode === 'matrix' ? (
          isLoading ? (
            <div className="flex justify-center items-center h-48 gap-2">
              <div className="w-3 h-3 bg-blue-600 rounded-full animate-bounce" />
              <div className="w-3 h-3 bg-blue-600 rounded-full animate-bounce [animation-delay:-.3s]" />
              <div className="w-3 h-3 bg-blue-600 rounded-full animate-bounce [animation-delay:-.5s]" />
              <span className="text-gray-400 text-sm ml-2">PSI 계산 중...</span>
            </div>
          ) : matrix ? (
            <PSIMatrixV2 data={matrix} onDataChange={refetchMatrix} />
          ) : (
            <div className="flex justify-center items-center h-48 text-gray-300">
              데이터가 없습니다. DP Target을 지정하고 PartList를 재계산하세요.
            </div>
          )
        ) : (
          <PSIRecordsTab />
        )}
      </div>
    </div>
  );
}
