import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Button } from '../components/ui/button';
import { PSIMatrixFull } from '../components/psi/PSIMatrixFull';
import { TutorialBox } from '../components/TutorialBox';

export default function PSIPage() {
  const [expeditorId, setExpeditorId] = useState<string>('all');
  const [supplyType, setSupplyType] = useState<string>('all');
  const [modelCode, setModelCode] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<string>(new Date().toISOString().split('T')[0]);

  const { data: matrix, isLoading } = useQuery({
    queryKey: ['psi-matrix-full', expeditorId, supplyType, modelCode, dateFrom],
    queryFn: async () => {
      const params: any = { date_from: dateFrom };
      if (expeditorId !== 'all') params.expeditor_user_id = expeditorId;
      if (supplyType !== 'all') params.supply_type = supplyType;
      if (modelCode !== 'all') params.model_code = modelCode;
      
      const res = await apiClient.get('/psi/matrix', { params });
      return res.data;
    }
  });

  const { data: users } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      try {
        const res = await apiClient.get('/admin/users');
        return res.data;
      } catch (e) {
        return [];
      }
    }
  });

  const { data: models } = useQuery({
    queryKey: ['psi-models'],
    queryFn: async () => {
      const res = await apiClient.get('/psi/models');
      return res.data;
    }
  });

  return (
    <div className="h-full flex flex-col bg-gray-50/30">
      {/* Sticky Header & Filter */}
      <div className="sticky top-0 z-20 bg-gray-50/90 backdrop-blur-sm p-4 space-y-4 shrink-0 shadow-sm border-b">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <span className="w-2 h-8 bg-blue-600 rounded-full"></span>
            PSI (수급현황 매트릭스)
          </h1>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => apiClient.post('/psi/recompute', { dates: [dateFrom] })}
          >
            현재일 기준 소요량 재계산
          </Button>
        </div>

        <TutorialBox pageKey="psi">
          수급현황 매트릭스입니다. 셀을 클릭하면 인라인 편집이 가능합니다. 날짜 범위와 필터를 설정하세요.
        </TutorialBox>

        {/* 필터 패널 */}
        <div className="flex flex-wrap gap-4 items-end">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 ml-1 uppercase tracking-wider">담당자 (Expeditor)</label>
            <select 
              value={expeditorId} 
              onChange={(e) => setExpeditorId(e.target.value)}
              className="flex h-9 w-[160px] rounded-md border border-input bg-background px-3 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">전체 담당자</option>
              {users?.map((u: any) => (
                <option key={u.id} value={u.id.toString()}>{u.display_name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 ml-1 uppercase tracking-wider">Supply Type</label>
            <select 
              value={supplyType} 
              onChange={(e) => setSupplyType(e.target.value)}
              className="flex h-9 w-[150px] rounded-md border border-input bg-background px-3 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">전체 유형</option>
              <option value="Assembly Pull">Assembly Pull</option>
              <option value="Supplier">Supplier</option>
              <option value="Phantom">Phantom</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 ml-1 uppercase tracking-wider">모델 (Model.Suffix)</label>
            <select 
              value={modelCode} 
              onChange={(e) => setModelCode(e.target.value)}
              className="flex h-9 w-[180px] rounded-md border border-input bg-background px-3 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">전체 모델</option>
              {models?.map((m: string) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 ml-1 uppercase tracking-wider">기준일 (D-Day)</label>
            <input 
              type="date" 
              value={dateFrom} 
              onChange={e => setDateFrom(e.target.value)} 
              className="flex h-9 w-[150px] rounded-md border border-input bg-background px-3 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500" 
            />
          </div>
        </div>
      </div>

      {/* 메인 매트릭스 */}
      <div className="flex-1 min-h-0 bg-white overflow-hidden m-4 rounded-xl border shadow-inner">
        {isLoading ? (
          <div className="h-full flex items-center justify-center space-x-2">
            <div className="w-3 h-3 bg-blue-600 rounded-full animate-bounce"></div>
            <div className="w-3 h-3 bg-blue-600 rounded-full animate-bounce [animation-delay:-.3s]"></div>
            <div className="w-3 h-3 bg-blue-600 rounded-full animate-bounce [animation-delay:-.5s]"></div>
            <span className="text-gray-500 text-sm font-medium ml-2">PSI 매트릭스 로드 중...</span>
          </div>
        ) : matrix ? (
          <PSIMatrixFull data={matrix} />
        ) : (
          <div className="h-full flex items-center justify-center text-gray-400">
            데이터를 불러올 수 없습니다.
          </div>
        )}
      </div>
    </div>
  );
}
