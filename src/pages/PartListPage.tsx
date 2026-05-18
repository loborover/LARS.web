import { useState, useMemo } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { Button } from '../../components/ui/button';
import { TutorialBox } from '../components/TutorialBox';
import { useColumnFilter } from '../hooks/useColumnFilter';
import { FilterableHeader } from '../components/FilterableHeader';
import {
  Calendar, Download, XCircle, List, Grid3x3, LayoutGrid, SlidersHorizontal, ChevronDown, ChevronUp
} from 'lucide-react';
import React from 'react';

type ViewMode = 'summary' | 'lot' | 'psi';

interface PartMeta {
  description: string | null;
  uom: string;
}

interface LotViewData {
  batch_id: number;
  part_columns: string[];
  part_meta: Record<string, PartMeta>;
  rows: any[];
}

interface FilterOptions {
  lines: string[];
  supply_types: string[];
  expeditors: { id: number; name: string }[];
}

interface ActiveFilters {
  line_code: string;
  supply_type: string;
  expeditor_user_id: number | null;
}

const EMPTY_FILTERS: ActiveFilters = { line_code: '', supply_type: '', expeditor_user_id: null };

function hasFilter(f: ActiveFilters) {
  return !!f.line_code || !!f.supply_type || f.expeditor_user_id !== null;
}

export default function PartListPage() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<ViewMode>('summary');
  const [planDate, setPlanDate] = useState(new Date().toISOString().split('T')[0]);
  const [filters, setFilters] = useState<ActiveFilters>(EMPTY_FILTERS);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);

  // ── BOM 모델 목록 (더블클릭 유효성 검사용) ─────────────────────────
  const { data: bomModels = [] } = useQuery<{ model_number: string }[]>({
    queryKey: ['bom-models-all'],
    queryFn: async () => (await apiClient.get('/bom/models', { params: { is_active: true } })).data,
    staleTime: 60000,
  });
  const bomModelSet = useMemo(() => new Set(bomModels.map(m => m.model_number)), [bomModels]);

  // ── 필터 옵션 ────────────────────────────────────────────────────────
  const { data: filterOptions } = useQuery<FilterOptions>({
    queryKey: ['pl-filter-options'],
    queryFn: async () => (await apiClient.get('/pl/filter-options')).data,
    staleTime: 60_000,
  });

  // ── 요약 쿼리 ────────────────────────────────────────────────────────
  const summaryQuery = useQuery({
    queryKey: ['pl-summary', planDate, filters],
    queryFn: async () => {
      const params: Record<string, any> = { plan_date: planDate };
      if (filters.line_code) params.line_code = filters.line_code;
      if (filters.supply_type) params.supply_type = filters.supply_type;
      if (filters.expeditor_user_id) params.expeditor_user_id = filters.expeditor_user_id;
      const res = await apiClient.get('/pl', { params });
      return res.data;
    },
    enabled: viewMode === 'summary' && !!planDate,
  });

  // ── Lot View 쿼리 ────────────────────────────────────────────────────
  const lotQuery = useQuery({
    queryKey: ['pl-lot-view', filters],
    queryFn: async () => {
      const params: Record<string, any> = {};
      if (filters.line_code) params.line_code = filters.line_code;
      if (filters.supply_type) params.supply_type = filters.supply_type;
      if (filters.expeditor_user_id) params.expeditor_user_id = filters.expeditor_user_id;
      const res = await apiClient.get('/pl/lot-view', { params });
      return res.data as LotViewData;
    },
    enabled: viewMode === 'lot',
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });

  // ── PSI Matrix 쿼리 ─────────────────────────────────────────────────
  const psiQuery = useQuery({
    queryKey: ['pl-psi-matrix', filters],
    queryFn: async () => {
      const params: Record<string, any> = {};
      if (filters.line_code) params.line_code = filters.line_code;
      if (filters.supply_type) params.supply_type = filters.supply_type;
      if (filters.expeditor_user_id) params.expeditor_user_id = filters.expeditor_user_id;
      const res = await apiClient.get('/pl/psi-matrix', { params });
      return res.data as { batch_id: number; date_columns: string[]; rows: any[] };
    },
    enabled: viewMode === 'psi',
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });

  // ── 요약 컬럼 필터 ───────────────────────────────────────────────────
  const filterProps = useColumnFilter(summaryQuery.data?.items ?? []);
  const { filtered, hasAnyFilter, clearAll } = filterProps;

  const handleExport = async () => {
    try {
      const res = await apiClient.get('/pl/export', {
        params: { plan_date: planDate },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `PL_${planDate}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      alert('다운로드 실패');
    }
  };

  const isLoading =
    (viewMode === 'summary' && summaryQuery.isLoading) ||
    (viewMode === 'lot' && lotQuery.isLoading) ||
    (viewMode === 'psi' && psiQuery.isLoading);

  const activeFilterCount = [filters.line_code, filters.supply_type, filters.expeditor_user_id].filter(Boolean).length;

  return (
    <div className="flex flex-col h-full">
      {/* ── 헤더 ────────────────────────────────────────── */}
      <div className="sticky top-0 z-20 bg-gray-50 pb-3 space-y-3">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Part List (소요자재목록)</h1>
          <div className="flex gap-2">
            {hasAnyFilter && viewMode === 'summary' && (
              <Button variant="ghost" size="sm" onClick={clearAll}
                className="text-red-500 hover:text-red-700 font-bold flex gap-1 items-center">
                <XCircle size={14} /> 필터 초기화
              </Button>
            )}
            {viewMode === 'summary' && (
              <Button onClick={handleExport}
                disabled={!summaryQuery.data || summaryQuery.data.items.length === 0}
                className="flex gap-2">
                <Download size={18} /> Excel 다운로드
              </Button>
            )}
          </div>
        </div>

        <TutorialBox pageKey="part-list">
          <b>요약</b>: 선택 날짜의 Target 배치 기준 총소요량 &nbsp;|&nbsp;
          <b>Lot 뷰</b>: Lot(행) × 품번(열) 피벗 — DP Target 기준 &nbsp;|&nbsp;
          <b>PSI 매트릭스</b>: 품번(행) × 날짜(열) 자재소요량 모니터링
        </TutorialBox>

        {/* ── 탭 + 날짜 + 필터 열기 버튼 ────────────────────────────── */}
        <div className="bg-white p-3 rounded-xl shadow-sm border flex items-center gap-4 flex-wrap">
          {/* 뷰 모드 탭 */}
          <div className="flex rounded-lg overflow-hidden border border-gray-200 text-sm font-semibold">
            {([
              { key: 'summary', icon: <List size={14} />, label: '요약' },
              { key: 'lot',     icon: <LayoutGrid size={14} />, label: 'Lot 뷰' },
              { key: 'psi',     icon: <Grid3x3 size={14} />, label: 'PSI 매트릭스' },
            ] as const).map(({ key, icon, label }) => (
              <button
                key={key}
                onClick={() => setViewMode(key)}
                className={`flex items-center gap-1 px-3 py-1.5 transition-colors ${
                  viewMode === key ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {icon} {label}
              </button>
            ))}
          </div>

          {/* 날짜 선택 (요약 모드만) */}
          {viewMode === 'summary' && (
            <div className="flex items-center gap-2">
              <Calendar size={14} className="text-gray-400" />
              <input
                type="date"
                value={planDate}
                onChange={e => setPlanDate(e.target.value)}
                className="h-8 rounded-md border border-input bg-background px-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {summaryQuery.data && (
                <span className="text-xs text-gray-400">
                  총 {summaryQuery.data.items.length}종 / {filtered.length}종 표시
                </span>
              )}
            </div>
          )}

          {viewMode !== 'summary' && (
            <span className="text-xs text-gray-400">
              {viewMode === 'lot'
                ? (lotQuery.isLoading ? '- Lots × - 품번' : `${lotQuery.data?.rows.length ?? 0} Lots × ${lotQuery.data?.part_columns.length ?? 0} 품번`)
                : (psiQuery.isLoading ? '- 품번 × - 날짜' : `${psiQuery.data?.rows.length ?? 0} 품번 × ${psiQuery.data?.date_columns.length ?? 0} 날짜`)}
            </span>
          )}

          {/* 필터 패널 토글 */}
          <div className="ml-auto flex items-center gap-2">
            {hasFilter(filters) && (
              <button
                onClick={() => setFilters(EMPTY_FILTERS)}
                className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700 font-semibold px-2 py-1 rounded-md hover:bg-red-50 transition-colors"
              >
                <XCircle size={12} /> 필터 초기화
              </button>
            )}
            <button
              onClick={() => setFilterPanelOpen(v => !v)}
              className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all ${
                activeFilterCount > 0
                  ? 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              <SlidersHorizontal size={13} />
              필터
              {activeFilterCount > 0 && (
                <span className="bg-white text-blue-600 text-[10px] font-black px-1 rounded-full leading-tight">
                  {activeFilterCount}
                </span>
              )}
              {filterPanelOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
          </div>
        </div>
      </div>

      {/* ── 필터 패널 (비스티키, 펼침) ─────────────────────────────────── */}
      {filterPanelOpen && (
        <div className="mb-3 bg-white border rounded-xl shadow-sm px-4 py-3">
          <div className="flex items-center gap-6 flex-wrap">
            {/* Expeditor */}
            <div className="flex flex-col gap-1 min-w-[180px]">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Expeditor (담당자)</label>
              <select
                value={filters.expeditor_user_id ?? ''}
                onChange={e => setFilters(f => ({
                  ...f,
                  expeditor_user_id: e.target.value ? Number(e.target.value) : null
                }))}
                className="h-8 rounded-md border border-gray-200 px-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">전체</option>
                {(filterOptions?.expeditors ?? []).map(u => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>

            {/* Supply Type */}
            <div className="flex flex-col gap-1 min-w-[160px]">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Supply Type</label>
              <select
                value={filters.supply_type}
                onChange={e => setFilters(f => ({ ...f, supply_type: e.target.value }))}
                className="h-8 rounded-md border border-gray-200 px-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">전체</option>
                {(filterOptions?.supply_types ?? []).map(st => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            {/* Line */}
            <div className="flex flex-col gap-1 min-w-[140px]">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Line</label>
              <select
                value={filters.line_code}
                onChange={e => setFilters(f => ({ ...f, line_code: e.target.value }))}
                className="h-8 rounded-md border border-gray-200 px-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">전체</option>
                {(filterOptions?.lines ?? []).map(l => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>

            {/* 적용된 필터 배지 */}
            {hasFilter(filters) && (
              <div className="flex items-center gap-1.5 flex-wrap pt-4">
                {filters.expeditor_user_id && (
                  <span className="inline-flex items-center gap-1 text-[11px] bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full font-semibold">
                    담당: {filterOptions?.expeditors.find(u => u.id === filters.expeditor_user_id)?.name}
                    <button onClick={() => setFilters(f => ({ ...f, expeditor_user_id: null }))} className="hover:text-blue-900">×</button>
                  </span>
                )}
                {filters.supply_type && (
                  <span className="inline-flex items-center gap-1 text-[11px] bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full font-semibold">
                    타입: {filters.supply_type}
                    <button onClick={() => setFilters(f => ({ ...f, supply_type: '' }))} className="hover:text-green-900">×</button>
                  </span>
                )}
                {filters.line_code && (
                  <span className="inline-flex items-center gap-1 text-[11px] bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-full font-semibold">
                    라인: {filters.line_code}
                    <button onClick={() => setFilters(f => ({ ...f, line_code: '' }))} className="hover:text-purple-900">×</button>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── 콘텐츠 ───────────────────────────────────────── */}
      <div className="flex-1 min-h-0 mt-2 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : viewMode === 'summary' ? (
          <SummaryTable filtered={filtered} filterProps={filterProps} />
        ) : viewMode === 'lot' ? (
          <LotViewTable data={lotQuery.data} navigate={navigate} bomModelSet={bomModelSet} />
        ) : (
          <PsiMatrixTable data={psiQuery.data} />
        )}
      </div>
    </div>
  );
}

/* ── 요약 테이블 ──────────────────────────────────────────────────────── */
function SummaryTable({ filtered, filterProps }: { filtered: any[]; filterProps: any }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border overflow-hidden h-full flex flex-col">
      <div className="flex-1 min-h-0 overflow-auto">
        <table className="w-full text-sm border-collapse">
          <thead className="sticky top-0 z-10 shadow-sm bg-gray-50">
            <tr>
              <FilterableHeader label="품번"   field="part_number" {...filterProps} className="w-48" />
              <FilterableHeader label="품명"   field="description" {...filterProps} />
              <th className="px-3 py-2 text-right text-[11px] font-black text-gray-400 uppercase bg-gray-50 border-b w-32">소요량</th>
              <th className="px-3 py-2 text-center text-[11px] font-black text-gray-400 uppercase bg-gray-50 border-b w-20">단위</th>
              <FilterableHeader label="협력사" field="vendor_raw"  {...filterProps} className="w-48" />
            </tr>
          </thead>
          <tbody className="divide-y bg-white">
            {filtered.map((item: any, idx: number) => (
              <tr key={idx} className="hover:bg-blue-50/20 transition-colors">
                <td className="px-3 py-1.5 font-bold text-blue-600 font-mono text-xs">{item.part_number}</td>
                <td className="px-3 py-1.5 text-xs truncate max-w-md" title={item.description}>{item.description}</td>
                <td className="px-3 py-1.5 text-right font-black text-blue-700 font-mono">
                  {item.total_required_qty.toLocaleString()}
                </td>
                <td className="px-3 py-1.5 text-center text-[10px] text-gray-400 font-bold">{item.uom}</td>
                <td className="px-3 py-1.5 text-[11px] text-gray-500">{item.vendor_raw || '-'}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center py-32 text-gray-400">
                  소요 자재 내역이 없거나 필터 결과가 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── Lot View 테이블 ─────────────────────────────────────────────────── */
function LotViewTable({
  data,
  navigate,
  bomModelSet,
}: {
  data?: LotViewData | null;
  navigate: (path: string) => void;
  bomModelSet: Set<string>;
}) {
  if (!data || data.rows.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-gray-400">
        Target 배치 데이터가 없습니다. DP 페이지에서 Target을 지정하세요.
      </div>
    );
  }

  const { part_columns, part_meta, rows } = data;
  const META_COLS = ['plan_date', 'wo_number', 'model_number', 'planned_qty'];
  const META_LABELS = ['날짜', 'W/O', '모델', '계획수량'];

  return (
    <div className="bg-white rounded-xl shadow-sm border overflow-hidden h-full flex flex-col">
      <div className="flex-1 min-h-0 overflow-auto">
        <table className="text-xs border-collapse" style={{ minWidth: `${(META_COLS.length + part_columns.length) * 100}px` }}>
          <thead className="sticky top-0 z-10 bg-gray-50 shadow-sm">
            {/* Row 1: 메타 레이블 + Description */}
            <tr>
              {META_LABELS.map((label, i) => (
                <th
                  key={i}
                  rowSpan={2}
                  className="sticky px-2 py-2 text-[10px] font-black text-gray-500 uppercase border-b border-r whitespace-nowrap bg-gray-100"
                  style={{ left: `${i * 100}px`, zIndex: 20 }}
                >
                  {label}
                </th>
              ))}
              {part_columns.map(pn => {
                const meta = part_meta?.[pn];
                return (
                  <th
                    key={pn}
                    className="px-2 py-1.5 text-[10px] font-medium text-gray-500 border-b border-r whitespace-nowrap max-w-[100px] truncate"
                    title={meta?.description ?? pn}
                  >
                    {meta?.description
                      ? (meta.description.length > 12 ? meta.description.slice(0, 12) + '…' : meta.description)
                      : '-'}
                  </th>
                );
              })}
            </tr>
            {/* Row 2: 품번 + UOM */}
            <tr>
              {part_columns.map(pn => {
                const meta = part_meta?.[pn];
                return (
                  <th
                    key={pn}
                    className="px-2 py-1.5 border-b border-r whitespace-nowrap"
                    title={pn}
                  >
                    <div className="text-[10px] font-bold text-blue-600 font-mono">
                      {pn.length > 10 ? pn.slice(-8) : pn}
                    </div>
                    <div className="text-[9px] text-gray-400 font-semibold">
                      {meta?.uom ?? 'EA'}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((row: any, idx: number) => (
              <tr key={idx} className="hover:bg-blue-50/30 transition-colors">
                <td className="sticky left-0 bg-white px-2 py-1 border-r font-mono text-gray-500 whitespace-nowrap" style={{ zIndex: 10 }}>
                  {row.plan_date}
                </td>
                <td className="sticky bg-white px-2 py-1 border-r font-bold font-mono whitespace-nowrap" style={{ left: '100px', zIndex: 10 }}>
                  {row.wo_number || '-'}
                </td>
                <td
                  className={`sticky bg-white px-2 py-1 border-r font-semibold whitespace-nowrap select-none ${
                    bomModelSet.has(row.model_number)
                      ? 'text-blue-600 cursor-pointer hover:text-blue-800 hover:underline'
                      : 'text-red-400 cursor-not-allowed'
                  }`}
                  style={{ left: '200px', zIndex: 10 }}
                  title={
                    bomModelSet.has(row.model_number)
                      ? `더블클릭: ${row.model_number} BOM 보기`
                      : `BOM 미등록: ${row.model_number}`
                  }
                  onDoubleClick={() => {
                    if (bomModelSet.has(row.model_number)) {
                      navigate(`/bom/${encodeURIComponent(row.model_number)}`);
                    }
                  }}
                >
                  {row.model_number}
                </td>
                <td className="sticky bg-white px-2 py-1 border-r text-right font-black text-gray-700 whitespace-nowrap" style={{ left: '300px', zIndex: 10 }}>
                  {row.planned_qty.toLocaleString()}
                </td>
                {part_columns.map(pn => {
                  const qty = row.parts[pn] ?? 0;
                  return (
                    <td key={pn} className={`px-2 py-1 border-r text-right font-mono ${qty > 0 ? 'text-gray-800' : 'text-gray-200'}`}>
                      {qty > 0 ? qty.toLocaleString(undefined, { maximumFractionDigits: 1 }) : ''}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── PSI Matrix 날짜 헬퍼 ────────────────────────────────────────────── */
const DAY_KO = ['일', '월', '화', '수', '목', '금', '토'];

function getISOWeekNumber(dateStr: string): number {
  const d = new Date(dateStr);
  // 월요일 시작 ISO 주차 계산
  const dayOfWeek = (d.getDay() + 6) % 7; // 0=월 ... 6=일
  const thursday = new Date(d);
  thursday.setDate(d.getDate() - dayOfWeek + 3); // 해당 주의 목요일
  const firstThursday = new Date(thursday.getFullYear(), 0, 1);
  const firstThursdayDayOfWeek = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - firstThursdayDayOfWeek + 3);
  return Math.round((thursday.getTime() - firstThursday.getTime()) / 604800000) + 1;
}

function parseDateInfo(dateStr: string) {
  const d = new Date(dateStr);
  return {
    mmdd: dateStr.slice(5),           // "MM-DD"
    day: DAY_KO[d.getDay()],          // "월"~"일"
    week: getISOWeekNumber(dateStr),   // 1~53
    isMon: (d.getDay() + 6) % 7 === 0, // 주 시작(월요일) 여부
  };
}

/* ── PSI Matrix 테이블 ───────────────────────────────────────────────── */
// 고정 열 너비 정의
const COL_DESC = 160;   // Description
const COL_VENDOR = 100; // 1차 협력사
const COL_LOWER = 90;   // 2차 협력사
const COL_PN = 130;     // Part Number
const COL_UOM = 50;     // UOM
const FIXED_WIDTH = COL_DESC + COL_VENDOR + COL_LOWER + COL_PN + COL_UOM;

function PsiMatrixTable({ data }: { data?: { date_columns: string[]; rows: any[] } | null }) {
  if (!data || data.rows.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-gray-400">
        Target 배치 데이터가 없습니다. DP 페이지에서 Target을 지정하세요.
      </div>
    );
  }

  const { date_columns, rows } = data;
  const dateInfos = date_columns.map(d => ({ d, ...parseDateInfo(d) }));

  // 주차별 그룹 (헤더 row 1용)
  const weekGroups: { week: number; count: number }[] = [];
  for (const { week } of dateInfos) {
    const last = weekGroups[weekGroups.length - 1];
    if (last && last.week === week) last.count++;
    else weekGroups.push({ week, count: 1 });
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border overflow-hidden h-full flex flex-col">
      <div className="flex-1 min-h-0 overflow-auto">
        <table className="text-xs border-collapse" style={{ minWidth: `${FIXED_WIDTH + date_columns.length * 58}px` }}>
          <thead className="sticky top-0 z-10 bg-gray-50 shadow-sm">
            {/* Row 1: 고정열 헤더 + Week 그룹 */}
            <tr className="bg-gray-100">
              <th className="sticky left-0 bg-gray-100 px-2 py-1.5 text-[10px] font-black text-gray-500 border-b border-r" style={{ zIndex: 20, minWidth: `${COL_DESC}px` }}>Description</th>
              <th className="sticky bg-gray-100 px-2 py-1.5 text-[10px] font-black text-gray-500 border-b border-r" style={{ left: `${COL_DESC}px`, zIndex: 20, minWidth: `${COL_VENDOR}px` }}>1차 협력사</th>
              <th className="sticky bg-gray-100 px-2 py-1.5 text-[10px] font-black text-gray-500 border-b border-r" style={{ left: `${COL_DESC + COL_VENDOR}px`, zIndex: 20, minWidth: `${COL_LOWER}px` }}>2차 협력사</th>
              <th className="sticky bg-gray-100 px-2 py-1.5 text-[10px] font-black text-blue-600 border-b border-r" style={{ left: `${COL_DESC + COL_VENDOR + COL_LOWER}px`, zIndex: 20, minWidth: `${COL_PN}px` }}>품번</th>
              <th className="sticky bg-gray-100 px-2 py-1.5 text-[10px] font-black text-gray-500 border-b border-r" style={{ left: `${COL_DESC + COL_VENDOR + COL_LOWER + COL_PN}px`, zIndex: 20, minWidth: `${COL_UOM}px` }}>UOM</th>
              {weekGroups.map(({ week, count }, i) => (
                <th key={i} colSpan={count}
                  className="px-2 py-1.5 text-[10px] font-black text-indigo-700 border-b border-r text-center bg-indigo-50 whitespace-nowrap"
                >
                  W{String(week).padStart(2, '0')}
                </th>
              ))}
            </tr>
            {/* Row 2: MM-DD + 요일 */}
            <tr>
              <th className="sticky left-0 bg-gray-50 px-2 py-1 border-b border-r" style={{ zIndex: 20 }} />
              <th className="sticky bg-gray-50 px-2 py-1 border-b border-r" style={{ left: `${COL_DESC}px`, zIndex: 20 }} />
              <th className="sticky bg-gray-50 px-2 py-1 border-b border-r" style={{ left: `${COL_DESC + COL_VENDOR}px`, zIndex: 20 }} />
              <th className="sticky bg-gray-50 px-2 py-1 text-[10px] font-black text-indigo-500 border-b border-r text-right" style={{ left: `${COL_DESC + COL_VENDOR + COL_LOWER}px`, zIndex: 20 }}>합계</th>
              <th className="sticky bg-gray-50 px-2 py-1 border-b border-r" style={{ left: `${COL_DESC + COL_VENDOR + COL_LOWER + COL_PN}px`, zIndex: 20 }} />
              {dateInfos.map(({ d, mmdd, day, isMon }) => (
                <th key={d}
                  className={`px-1 py-1 text-center border-b border-r whitespace-nowrap ${isMon ? 'border-l-2 border-l-indigo-300' : ''}`}
                  title={d}
                >
                  <div className="text-[10px] font-bold text-gray-700">{mmdd}</div>
                  <div className={`text-[9px] font-black ${day === '토' ? 'text-blue-500' : day === '일' ? 'text-red-500' : 'text-gray-400'}`}>
                    {day}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((row, idx) => (
              <tr key={idx} className="hover:bg-indigo-50/30 transition-colors">
                <td className="sticky left-0 bg-white px-2 py-1 border-r text-[11px] text-gray-600 truncate" style={{ zIndex: 10, maxWidth: `${COL_DESC}px` }} title={row.description ?? ''}>
                  {row.description || '-'}
                </td>
                <td className="sticky bg-white px-2 py-1 border-r text-[10px] text-gray-500 truncate" style={{ left: `${COL_DESC}px`, zIndex: 10, maxWidth: `${COL_VENDOR}px` }} title={row.vendor_raw ?? ''}>
                  {row.vendor_raw || '-'}
                </td>
                <td className="sticky bg-white px-2 py-1 border-r text-[10px] text-gray-400 truncate" style={{ left: `${COL_DESC + COL_VENDOR}px`, zIndex: 10, maxWidth: `${COL_LOWER}px` }} title={row.lower_vendor_raw ?? ''}>
                  {row.lower_vendor_raw || '-'}
                </td>
                <td className="sticky bg-white px-2 py-1 border-r font-bold text-blue-700 font-mono text-[11px] whitespace-nowrap" style={{ left: `${COL_DESC + COL_VENDOR + COL_LOWER}px`, zIndex: 10 }}>
                  {row.part_number}
                </td>
                <td className="sticky bg-white px-2 py-1 border-r text-center text-[10px] text-gray-400 font-bold whitespace-nowrap" style={{ left: `${COL_DESC + COL_VENDOR + COL_LOWER + COL_PN}px`, zIndex: 10 }}>
                  {row.uom || 'EA'}
                </td>
                {dateInfos.map(({ d, isMon }) => {
                  const qty = row.by_date[d] ?? 0;
                  return (
                    <td key={d} className={`px-1.5 py-1 border-r text-right font-mono text-[11px] ${isMon ? 'border-l-2 border-l-indigo-200' : ''} ${qty > 0 ? 'text-gray-800 bg-blue-50/40' : 'text-gray-200'}`}>
                      {qty > 0 ? qty.toLocaleString(undefined, { maximumFractionDigits: 0 }) : ''}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot className="sticky bottom-0 bg-gray-50 border-t-2 border-gray-300">
            <tr>
              <td className="sticky left-0 bg-gray-50 px-2 py-1.5 font-black text-xs text-gray-600 border-r" style={{ zIndex: 10 }} colSpan={3}>
                일별 합계
              </td>
              <td className="sticky bg-gray-50 px-2 py-1.5 font-black text-indigo-700 text-right border-r font-mono" style={{ left: `${COL_DESC + COL_VENDOR + COL_LOWER}px`, zIndex: 10 }}>
                {rows.reduce((s: number, r: any) => s + r.total_qty, 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </td>
              <td className="sticky bg-gray-50 px-2 py-1.5 border-r" style={{ left: `${COL_DESC + COL_VENDOR + COL_LOWER + COL_PN}px`, zIndex: 10 }} />

              {dateInfos.map(({ d, isMon }) => {
                const colTotal = rows.reduce((s, r) => s + (r.by_date[d] ?? 0), 0);
                return (
                  <td key={d} className={`px-1.5 py-1.5 border-r text-right font-black text-gray-700 font-mono ${isMon ? 'border-l-2 border-l-indigo-300' : ''}`}>
                    {colTotal > 0 ? colTotal.toLocaleString(undefined, { maximumFractionDigits: 0 }) : '-'}
                  </td>
                );
              })}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
