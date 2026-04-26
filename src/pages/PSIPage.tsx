import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Button } from '../../components/ui/button';

export default function PSIPage() {
  const [dateFrom, setDateFrom] = useState('2026-04-20');
  const [dateTo, setDateTo] = useState('2026-05-04');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['psi-matrix', dateFrom, dateTo],
    queryFn: async () => {
      const res = await apiClient.get('/psi', { params: { date_from: dateFrom, date_to: dateTo } });
      return res.data;
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ itemId, date, value }: { itemId: number, date: string, value: number }) => {
      const res = await apiClient.put(`/psi/${itemId}/${date}`, { available_qty: value });
      return { itemId, date, cell: res.data };
    },
    onSuccess: (updatedData) => {
      queryClient.setQueryData(['psi-matrix', dateFrom, dateTo], (old: any) => {
        if (!old) return old;
        const key = `${updatedData.itemId}_${updatedData.date}`;
        return {
          ...old,
          cells: {
            ...old.cells,
            [key]: updatedData.cell
          }
        };
      });
    }
  });

  const handleCellBlur = (itemId: number, date: string, valueStr: string) => {
    const val = parseFloat(valueStr);
    if (!isNaN(val)) {
      updateMutation.mutate({ itemId, date, value: val });
    }
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex justify-between items-center shrink-0">
        <h1 className="text-2xl font-bold">PSI (수급현황)</h1>
      </div>

      <div className="bg-white p-4 rounded shadow flex space-x-4 items-end shrink-0">
        <div>
          <label className="block text-sm text-gray-500 mb-1">From</label>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="border p-2 rounded" />
        </div>
        <div>
          <label className="block text-sm text-gray-500 mb-1">To</label>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="border p-2 rounded" />
        </div>
        <Button onClick={() => apiClient.post('/psi/recompute', { dates: data?.dates || [] })}>전체 재계산</Button>
      </div>

      <div className="flex-1 bg-white rounded shadow overflow-hidden relative">
        {isLoading ? (
          <div className="p-4">Loading matrix...</div>
        ) : data && data.items.length > 0 ? (
          <div className="overflow-auto w-full h-[600px]">
            <table className="border-collapse min-w-full text-sm table-fixed">
              <thead className="bg-gray-50 sticky top-0 z-20">
                <tr>
                  <th className="border p-2 min-w-[200px] sticky left-0 z-30 bg-gray-100 shadow-sm text-left">품목</th>
                  {data.dates.map((d: string) => (
                    <th key={d} className="border p-2 min-w-[80px] text-center">{d.slice(5)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((item: any) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="border p-2 sticky left-0 z-10 bg-white font-medium shadow-sm break-words">
                      <div className="text-blue-600">{item.part_number}</div>
                      <div className="text-xs text-gray-500 line-clamp-1">{item.description}</div>
                    </td>
                    {data.dates.map((d: string) => {
                      const cellKey = `${item.id}_${d}`;
                      const cell = data.cells[cellKey];
                      const req = cell?.required_qty || 0;
                      const avail = cell?.available_qty;
                      const shortage = cell?.shortage_qty || 0;
                      
                      let bgClass = '';
                      if (shortage < 0) bgClass = 'bg-red-100 border-red-300';
                      else if (shortage === 0 && req > 0) bgClass = 'bg-green-50';

                      return (
                        <td key={d} className={`border p-1 ${bgClass} text-center group`}>
                          <div className="flex flex-col space-y-1">
                            <div className="text-xs text-gray-400">R: {req.toLocaleString()}</div>
                            <input 
                              type="number" 
                              className="w-full bg-transparent text-center focus:outline-blue-500 focus:bg-white rounded px-1"
                              defaultValue={avail ?? ''}
                              placeholder="-"
                              onBlur={(e) => handleCellBlur(item.id, d, e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                            />
                            {shortage < 0 && <div className="text-xs text-red-600 font-bold">{shortage.toLocaleString()}</div>}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-gray-500">조회된 품목이 없습니다. IT 마스터에 부품을 등록하세요.</div>
        )}
      </div>
    </div>
  );
}
