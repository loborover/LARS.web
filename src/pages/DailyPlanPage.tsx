import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { TutorialBox } from '../components/TutorialBox';
import { useColumnFilter } from '../hooks/useColumnFilter';
import { FilterableHeader } from '../components/FilterableHeader';
import DailyPlanPrintView from '../components/dp/DailyPlanPrintView';
import { Calendar, XCircle, Trash2 } from 'lucide-react';
import React from 'react';

interface DpBatch {
  batch_id: number;
  date_min: string | null;
  date_max: string | null;
  lot_count: number;
  finished_at: string | null;
  is_target: boolean;
  data_source: string;  // "local" | "erp"
}

export interface LotRaw {
  line_code: string;
  planned_start: string | null;
  wo_number: string;
  model_number: string;
  planned_qty: number;
  input_qty: number;
  output_qty: number;
  remain_qty: number;
  daily_qty: Record<string, number>;
}

function DataSourceTag({ source }: { source: string }) {
  if (source === 'erp') {
    return (
      <span className="text-[9px] bg-purple-100 text-purple-700 border border-purple-200 px-1.5 py-0.5 rounded font-bold uppercase tracking-tighter">
        ERP
      </span>
    );
  }
  return (
    <span className="text-[9px] bg-gray-100 text-gray-500 border border-gray-200 px-1.5 py-0.5 rounded font-bold uppercase tracking-tighter">
      Local
    </span>
  );
}

export default function DailyPlanPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'raw' | 'print'>('raw');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Batch 목록
  const { data: batches = [] } = useQuery<DpBatch[]>({
    queryKey: ['dp-batches'],
    queryFn: async () => (await apiClient.get('/dp/batches')).data,
  });

  // 자동으로 첫 번째 batch 선택 (최신 배치)
  useEffect(() => {
    if (batches.length > 0 && selectedBatchId === null) {
      const target = batches.find(b => b.is_target);
      if (target) {
        setSelectedBatchId(target.batch_id);
      } else {
        setSelectedBatchId(batches[0].batch_id);
      }
    }
  }, [batches, selectedBatchId]);

  // Raw lots
  const { data: lots = [], isLoading } = useQuery<LotRaw[]>({
    queryKey: ['dp-lots-raw', selectedBatchId],
    queryFn: async () => (await apiClient.get('/dp/lots-raw', { params: { batch_id: selectedBatchId } })).data,
    enabled: !!selectedBatchId,
  });

  const filterProps = useColumnFilter(lots);
  const { filtered: filteredLots, hasAnyFilter, clearAll } = filterProps;

  // Set Target mutation
  const setTargetMutation = useMutation({
    mutationFn: async (batch_id: number) =>
      apiClient.post('/dp/set-target', null, { params: { batch_id } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dp-batches'] }),
  });

  // Delete batch mutation
  const deleteMutation = useMutation({
    mutationFn: async (batch_id: number) =>
      apiClient.delete(`/dp/batches/${batch_id}`),
    onSuccess: (_, deletedBatchId) => {
      queryClient.invalidateQueries({ queryKey: ['dp-batches'] });
      // 삭제된 배치가 현재 선택된 배치였으면 선택 해제
      if (selectedBatchId === deletedBatchId) {
        setSelectedBatchId(null);
      }
      setConfirmDeleteId(null);
    },
    onError: () => {
      setConfirmDeleteId(null);
      alert('삭제 중 오류가 발생했습니다.');
    },
  });

  // BOM 모델 목록 (연결 여부 판단용)
  const { data: bomModels = [] } = useQuery<{ model_number: string }[]>({
    queryKey: ['bom-models-all'],
    queryFn: async () => (await apiClient.get('/bom/models', { params: { is_active: true } })).data,
    staleTime: 60000,
  });
  const bomModelSet = useMemo(
    () => new Set(bomModels.map((m) => m.model_number)),
    [bomModels]
  );

  // 동적 날짜 컬럼 계산
  const dateColumns = Array.from(
    new Set(filteredLots.flatMap((l) => Object.keys(l.daily_qty)))
  ).sort();

  const targetBatch = batches.find((b) => b.is_target);

  return (
    <div className="flex flex-col h-full">
      {/* Sticky 머릿말 */}
      <div className="sticky top-0 z-20 bg-gray-50 pb-3 space-y-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Calendar className="text-blue-600" />
              Daily Plan (일일생산계획)
            </h1>
            {targetBatch && (
              <span className="text-xs bg-green-100 text-green-700 border border-green-300 px-2 py-1 rounded-full font-semibold shadow-sm">
                Current Target: {targetBatch.date_min} ~ {targetBatch.date_max}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {hasAnyFilter && (
              <button
                onClick={clearAll}
                className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700 font-bold bg-red-50 px-3 py-1.5 rounded-lg border border-red-100 transition-all"
              >
                <XCircle size={14} />
                필터 초기화
              </button>
            )}

            {/* 뷰 전환 탭 */}
            <div className="flex rounded-lg border border-gray-200 overflow-hidden text-[10px] font-bold uppercase tracking-tight shadow-sm shrink-0">
              <button
                onClick={() => setViewMode('raw')}
                className={`px-3 py-1.5 transition-all ${viewMode === 'raw' ? 'bg-gray-800 text-white shadow-inner' : 'bg-white text-gray-500 hover:bg-gray-50'}`}
              >
                Raw Table
              </button>
              <button
                onClick={() => setViewMode('print')}
                className={`px-3 py-1.5 transition-all ${viewMode === 'print' ? 'bg-gray-800 text-white shadow-inner' : 'bg-white text-gray-500 hover:bg-gray-50'}`}
              >
                Print View
              </button>
            </div>
          </div>
        </div>

        <TutorialBox pageKey="daily-plan">
          좌측 목록에서 열람할 계획 파일을 선택하세요. <b>[Set as Target]</b>을 클릭하면 해당 계획이 PSI 및 소요자재 산출의 기준이 됩니다. <b>Local</b> 태그는 수동 import, <b>ERP</b> 태그는 ERP 연동 데이터를 의미합니다.
        </TutorialBox>
      </div>

      {/* 본문: 좌측 batch 목록 + 우측 테이블 */}
      <div className="flex flex-1 min-h-0 gap-4 mt-2">

        {/* 좌측: Batch 목록 */}
        <div className="w-72 shrink-0 overflow-y-auto space-y-2 pr-1 no-print">
          {batches.map((b) => (
            <div
              key={b.batch_id}
              onClick={() => setSelectedBatchId(b.batch_id)}
              className={`p-3 rounded-xl border cursor-pointer transition-all relative ${
                selectedBatchId === b.batch_id
                  ? 'border-blue-500 bg-blue-50 shadow-md ring-1 ring-blue-200'
                  : 'border-gray-200 bg-white hover:border-blue-300 hover:shadow-sm'
              }`}
            >
              {/* 헤더: 날짜 범위 + Target 배지 + 출처 태그 */}
              <div className="flex items-center justify-between mb-1 gap-1">
                <span className={`font-bold text-sm truncate ${selectedBatchId === b.batch_id ? 'text-blue-700' : 'text-gray-700'}`}>
                  {b.date_min} ~ {b.date_max}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <DataSourceTag source={b.data_source} />
                  {b.is_target && (
                    <span className="text-[9px] bg-blue-600 text-white px-1.5 py-0.5 rounded-sm font-black uppercase">
                      Target
                    </span>
                  )}
                </div>
              </div>

              {/* 메타 정보 */}
              <div className="text-[11px] text-gray-500 mb-2 flex justify-between">
                <span>{b.lot_count} lots</span>
                <span>{b.finished_at?.slice(5, 16).replace('T', ' ')}</span>
              </div>

              {/* 액션 버튼 */}
              <div className="flex gap-1.5">
                {!b.is_target && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setTargetMutation.mutate(b.batch_id);
                    }}
                    className="flex-1 py-1 text-[11px] text-blue-600 font-semibold hover:bg-blue-100 bg-white border border-blue-200 rounded-md transition-colors"
                  >
                    Set as Target
                  </button>
                )}

                {/* 삭제 버튼 */}
                {confirmDeleteId === b.batch_id ? (
                  /* 확인 상태 */
                  <div
                    className="flex gap-1 flex-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => deleteMutation.mutate(b.batch_id)}
                      disabled={deleteMutation.isPending}
                      className="flex-1 py-1 text-[11px] text-white font-bold bg-red-500 hover:bg-red-600 rounded-md transition-colors disabled:opacity-50"
                    >
                      {deleteMutation.isPending ? '삭제 중...' : '확인 삭제'}
                    </button>
                    <button
                      onClick={() => setConfirmDeleteId(null)}
                      className="flex-1 py-1 text-[11px] text-gray-600 font-semibold bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
                    >
                      취소
                    </button>
                  </div>
                ) : (
                  /* 기본 삭제 버튼 */
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmDeleteId(b.batch_id);
                    }}
                    title="이 배치 삭제"
                    className={`flex items-center justify-center px-2 py-1 rounded-md border transition-colors text-[11px] ${
                      b.is_target
                        ? 'border-gray-100 text-gray-300 bg-white cursor-not-allowed'
                        : 'border-red-100 text-red-400 hover:bg-red-50 hover:text-red-600 bg-white'
                    }`}
                    disabled={b.is_target}
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>

              {/* Target 배치 삭제 안내 */}
              {b.is_target && confirmDeleteId === b.batch_id && (
                <p className="text-[10px] text-orange-500 mt-1">
                  Target 배치입니다. 먼저 다른 배치를 Target으로 설정하세요.
                </p>
              )}
            </div>
          ))}
          {batches.length === 0 && (
            <div className="text-sm text-gray-400 p-8 text-center bg-white rounded-xl border border-dashed">
              DP 파일이 없습니다.<br />Import 탭에서 업로드하세요.
            </div>
          )}
        </div>

        {/* 우측: 테이블 영역 */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {viewMode === 'raw' ? (
            <div className="flex-1 overflow-hidden bg-white rounded-xl border shadow-sm flex flex-col">
              {isLoading ? (
                <div className="flex-1 flex flex-col items-center justify-center space-y-4">
                  <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-gray-400 text-sm font-medium">데이터 로드 중...</p>
                </div>
              ) : filteredLots.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-gray-400 font-medium">
                  {selectedBatchId ? '필터링된 데이터가 없습니다.' : '좌측에서 Batch를 선택하세요.'}
                </div>
              ) : (
                <div className="flex-1 overflow-auto">
                  <table className="w-full text-xs border-collapse relative">
                    <thead className="sticky top-0 bg-gray-100 z-10 shadow-sm">
                      <tr>
                        <FilterableHeader label="Line" field="line_code" {...filterProps} className="text-left whitespace-nowrap" />
                        <th className="px-3 py-2.5 text-left border-b font-bold text-gray-600 whitespace-nowrap">PST (Start)</th>
                        <FilterableHeader label="W/O (제번)" field="wo_number" {...filterProps} className="text-left whitespace-nowrap" />
                        <FilterableHeader label="Model.Suffix" field="model_number" {...filterProps} className="text-left whitespace-nowrap" />
                        <th className="px-3 py-2.5 text-right border-b font-bold text-gray-600 whitespace-nowrap">Lot Qty</th>
                        <th className="px-3 py-2.5 text-right border-b font-bold text-gray-600 whitespace-nowrap">Remain</th>
                        {dateColumns.map((d) => (
                          <th key={d} className="px-3 py-2.5 text-right border-b font-bold text-gray-600 whitespace-nowrap">
                            {d.slice(5)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y border-b">
                      {filteredLots.map((lot, idx) => (
                        <tr key={idx} className="hover:bg-blue-50/50 transition-colors group">
                          <td className="px-3 py-2 font-mono text-xs font-semibold text-purple-700 bg-purple-50/30 whitespace-nowrap">
                            {lot.line_code || '-'}
                          </td>
                          <td className="px-3 py-2 text-gray-400 whitespace-nowrap">
                            {lot.planned_start ? lot.planned_start.slice(5, 16).replace('T', ' ') : '-'}
                          </td>
                          <td className="px-3 py-2 font-mono font-bold text-gray-700 whitespace-nowrap">{lot.wo_number}</td>
                          <td
                            className={`px-3 py-2 font-medium whitespace-nowrap select-none ${
                              bomModelSet.has(lot.model_number)
                                ? 'text-blue-600 cursor-pointer hover:text-blue-800 hover:underline'
                                : 'text-red-500 cursor-not-allowed'
                            }`}
                            title={
                              bomModelSet.has(lot.model_number)
                                ? `더블클릭: ${lot.model_number} BOM 보기`
                                : `BOM 미등록: ${lot.model_number}`
                            }
                            onDoubleClick={() => {
                              if (bomModelSet.has(lot.model_number)) {
                                navigate(`/bom/${encodeURIComponent(lot.model_number)}`);
                              }
                            }}
                          >
                            {lot.model_number}
                          </td>
                          <td className="px-3 py-2 text-right font-semibold text-gray-700">{lot.planned_qty.toLocaleString()}</td>
                          <td className={`px-3 py-2 text-right font-black ${lot.remain_qty > 0 ? 'text-orange-500' : 'text-green-600'}`}>
                            {lot.remain_qty.toLocaleString()}
                          </td>
                          {dateColumns.map((d) => (
                            <td key={d} className={`px-3 py-2 text-right font-medium ${lot.daily_qty[d] ? 'text-gray-900 bg-blue-50/20' : 'text-gray-300'}`}>
                              {lot.daily_qty[d] ? lot.daily_qty[d].toLocaleString() : '-'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="sticky bottom-0 bg-gray-900 text-white z-10">
                      <tr className="font-bold">
                        <td colSpan={4} className="px-3 py-2.5 text-right uppercase tracking-wider text-[10px]">Grand Total</td>
                        <td className="px-3 py-2.5 text-right text-sm">
                          {filteredLots.reduce((s, l) => s + l.planned_qty, 0).toLocaleString()}
                        </td>
                        <td className="px-3 py-2.5 text-right text-sm">
                          {filteredLots.reduce((s, l) => s + l.remain_qty, 0).toLocaleString()}
                        </td>
                        {dateColumns.map((d) => (
                          <td key={d} className="px-3 py-2.5 text-right text-sm text-blue-300">
                            {filteredLots.reduce((s, l) => s + (l.daily_qty[d] || 0), 0).toLocaleString()}
                          </td>
                        ))}
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          ) : (
            /* Print View */
            isLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center space-y-4">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-gray-400 text-sm font-medium">데이터 로드 중...</p>
              </div>
            ) : !selectedBatchId ? (
              <div className="flex-1 flex items-center justify-center text-gray-400 font-medium">
                좌측에서 Batch를 선택하세요.
              </div>
            ) : (
              <DailyPlanPrintView lots={filteredLots} />
            )
          )}
        </div>
      </div>
    </div>
  );
}
