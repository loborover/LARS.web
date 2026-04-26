import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/table';
import { Button } from '../../components/ui/button';

export default function DailyPlanPage() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  
  const { data: plans, isLoading } = useQuery({
    queryKey: ['dp-plans', dateFrom, dateTo],
    queryFn: async () => {
      const params: any = {};
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      const res = await apiClient.get('/dp', { params });
      return res.data;
    }
  });

  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const { data: lots, isLoading: loadingLots } = useQuery({
    queryKey: ['dp-lots', selectedPlanId],
    queryFn: async () => {
      const res = await apiClient.get(`/dp/${selectedPlanId}/lots`);
      return res.data;
    },
    enabled: !!selectedPlanId
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Daily Plan (일일생산계획)</h1>
      </div>

      <div className="flex space-x-4 bg-white p-4 rounded shadow">
        <div>
          <label className="block text-sm text-gray-500">From</label>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="border p-2 rounded" />
        </div>
        <div>
          <label className="block text-sm text-gray-500">To</label>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="border p-2 rounded" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Plans Table */}
        <div className="bg-white rounded shadow overflow-hidden">
          <div className="p-4 border-b font-semibold">계획 목록</div>
          {isLoading ? <div className="p-4">Loading...</div> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>날짜</TableHead>
                  <TableHead>라인</TableHead>
                  <TableHead>로트 수</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plans?.map((p: any) => (
                  <TableRow key={p.plan_id} className={selectedPlanId === p.plan_id ? 'bg-blue-50' : ''}>
                    <TableCell>{p.plan_date}</TableCell>
                    <TableCell>{p.line_name}</TableCell>
                    <TableCell>{p.lot_count}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => setSelectedPlanId(p.plan_id)}>
                        상세
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>

        {/* Lots Table */}
        <div className="bg-white rounded shadow overflow-hidden">
          <div className="p-4 border-b font-semibold">로트 상세</div>
          {!selectedPlanId ? <div className="p-4 text-gray-500">좌측에서 계획을 선택하세요.</div> : loadingLots ? <div className="p-4">Loading...</div> : (
            <div className="overflow-x-auto max-h-[500px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>W/O</TableHead>
                    <TableHead>모델</TableHead>
                    <TableHead>계획수량</TableHead>
                    <TableHead>실적</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lots?.map((l: any) => (
                    <TableRow key={l.id}>
                      <TableCell>{l.wo_number}</TableCell>
                      <TableCell>{l.model_code}</TableCell>
                      <TableCell>{l.planned_qty}</TableCell>
                      <TableCell>{l.output_qty}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
