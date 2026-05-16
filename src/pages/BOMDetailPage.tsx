import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Button } from '../../components/ui/button';
import { BOMTree } from '../components/bom/BOMTree';
import { BOMAmountView } from '../components/bom/BOMAmountView';
import { TutorialBox } from '../components/TutorialBox';
import { ArrowLeft, Search, GitBranch, List } from 'lucide-react';

export default function BOMDetailPage() {
  const { modelCode } = useParams();
  const navigate = useNavigate();
  const [reverseSearch, setReverseSearch] = useState('');
  const [reverseResult, setReverseResult] = useState<any>(null);
  const [viewMode, setViewMode] = useState<'tree' | 'amount'>('tree');

  // BOM Tree 데이터
  const { data, isLoading } = useQuery({
    queryKey: ['bom-detail', modelCode],
    queryFn: async () => {
      const res = await apiClient.get(`/bom/models/${encodeURIComponent(modelCode || '')}`);
      return res.data;
    },
    enabled: !!modelCode,
  });

  // BOM Amount 데이터 (Amount 뷰 선택 시 로딩)
  const { data: amountData, isLoading: amountLoading } = useQuery({
    queryKey: ['bom-amount', modelCode],
    queryFn: async () => {
      const res = await apiClient.get(`/bom/amount/${encodeURIComponent(modelCode || '')}`);
      return res.data;
    },
    enabled: !!modelCode && viewMode === 'amount',
  });

  const handleReverseLookup = async () => {
    if (!reverseSearch) return;
    try {
      const res = await apiClient.get('/bom/reverse', { params: { part_number: reverseSearch } });
      setReverseResult(res.data.models);
    } catch (e) {
      console.error(e);
      setReverseResult([]);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Sticky 머릿말 */}
      <div className="sticky top-0 z-20 bg-gray-50 pb-3 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate('/bom')} className="flex gap-1 items-center">
              <ArrowLeft size={16} /> 목록
            </Button>
            <h1 className="text-2xl font-bold">BOM 상세: {data?.model?.model_number || modelCode}</h1>
          </div>

          {/* 뷰 전환 토글 */}
          <div className="flex rounded-lg border border-gray-200 overflow-hidden text-[11px] font-bold shadow-sm shrink-0">
            <button
              onClick={() => setViewMode('tree')}
              className={`flex items-center gap-1.5 px-4 py-2 transition-all ${
                viewMode === 'tree'
                  ? 'bg-gray-800 text-white shadow-inner'
                  : 'bg-white text-gray-500 hover:bg-gray-50'
              }`}
            >
              <GitBranch size={13} />
              Tree View
            </button>
            <button
              onClick={() => setViewMode('amount')}
              className={`flex items-center gap-1.5 px-4 py-2 transition-all ${
                viewMode === 'amount'
                  ? 'bg-blue-600 text-white shadow-inner'
                  : 'bg-white text-gray-500 hover:bg-gray-50'
              }`}
            >
              <List size={13} />
              Amount View
            </button>
          </div>
        </div>

        <TutorialBox pageKey="bom-detail">
          <b>Tree View</b>: BOM 계층 구조 탐색. 대체품(S)은 본부품 바로 아래에 표시됩니다.<br/>
          <b>Amount View</b>: 계층 소요량 전개 후 품번별 합산 결과. DP와 조인하여 일일 자재소요량 계산 기준입니다.
        </TutorialBox>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white p-4 rounded-xl shadow-sm border">
            <h2 className="text-sm font-bold mb-3 flex items-center gap-2">
              <Search size={16} className="text-blue-500" /> 역조회 (Where-used)
            </h2>
            <div className="flex space-x-2">
              <input
                type="text"
                placeholder="부품번호 입력..."
                value={reverseSearch}
                onChange={(e) => setReverseSearch(e.target.value)}
                className="flex-1 px-3 py-1.5 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Button size="sm" onClick={handleReverseLookup}>조회</Button>
            </div>
            {reverseResult && (
              <div className="mt-3 max-h-40 overflow-y-auto">
                <h3 className="text-xs font-semibold text-gray-500 mb-1">사용된 모델 ({reverseResult.length}건):</h3>
                <div className="flex flex-wrap gap-2">
                  {reverseResult.map((m: any) => (
                    <button
                      key={m.id}
                      className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded hover:bg-blue-100 font-medium"
                      onClick={() => navigate(`/bom/${encodeURIComponent(m.model_number)}`)}
                    >
                      {m.model_number}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white p-4 rounded-xl shadow-sm border flex flex-col justify-center">
            <div className="text-xs text-gray-500 mb-1">모델 정보</div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-gray-800">{data?.model?.model_code}</span>
              {data?.model?.suffix && (
                <>
                  <span className="text-gray-400">.</span>
                  <span className="text-xl font-bold text-blue-600">{data?.model?.suffix}</span>
                </>
              )}
            </div>
            <div className="text-sm text-gray-500 mt-1">{data?.model?.description || '-'}</div>
            <div className="flex gap-4 mt-2 text-xs text-gray-400">
              <span>Version: {data?.model?.version}</span>
              <span>총 {data?.items?.length ?? 0}개 부품</span>
              {amountData && (
                <span className="text-blue-500 font-semibold">
                  고유 품번 {amountData.items?.length ?? 0}개
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 스크롤 콘텐츠 */}
      <div className="flex-1 min-h-0 mt-4 overflow-auto bg-white rounded-xl shadow-sm border p-6">
        {viewMode === 'tree' ? (
          isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-gray-500">BOM 구조 분석 중...</p>
            </div>
          ) : data ? (
            <BOMTree items={data.items} />
          ) : (
            <div className="py-20 text-center text-gray-400">모델을 찾을 수 없거나 데이터가 없습니다.</div>
          )
        ) : (
          amountLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-gray-500">소요량 산출 중...</p>
            </div>
          ) : amountData ? (
            <BOMAmountView items={amountData.items} />
          ) : (
            <div className="py-20 text-center text-gray-400">소요량 데이터를 불러올 수 없습니다.</div>
          )
        )}
      </div>
    </div>
  );
}
