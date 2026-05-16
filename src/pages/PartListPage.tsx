import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/table';
import { Button } from '../../components/ui/button';

export default function PartListPage() {
  const [planDate, setPlanDate] = useState('2026-04-20');
  
  const { data, isLoading } = useQuery({
    queryKey: ['pl', planDate],
    queryFn: async () => {
      const res = await apiClient.get('/pl', { params: { plan_date: planDate } });
      return res.data;
    },
    enabled: !!planDate
  });

  const handleExport = async () => {
    if (!planDate) return;
    try {
      const res = await apiClient.get('/pl/export', { 
        params: { plan_date: planDate },
        responseType: 'blob' 
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `PL_${planDate}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (e) {
      console.error(e);
      alert('다운로드 실패');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Part List (소요자재목록)</h1>
        <Button onClick={handleExport} disabled={!data || data.items.length === 0}>Excel 다운로드</Button>
      </div>

      <div className="bg-white p-4 rounded shadow flex space-x-4 items-end">
        <div>
          <label className="block text-sm text-gray-500 mb-1">계획 일자</label>
          <input 
            type="date" 
            value={planDate} 
            onChange={(e) => setPlanDate(e.target.value)} 
            className="border p-2 rounded w-48"
          />
        </div>
      </div>

      {isLoading ? (
        <div>Loading...</div>
      ) : data ? (
        <div className="bg-white rounded shadow overflow-x-auto max-h-[600px]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>품번</TableHead>
                <TableHead>품명</TableHead>
                <TableHead className="text-right">소요량</TableHead>
                <TableHead>단위</TableHead>
                <TableHead>업체</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((item: any, idx: number) => (
                <TableRow key={idx}>
                  <TableCell className="font-medium">{item.part_number}</TableCell>
                  <TableCell>{item.description}</TableCell>
                  <TableCell className="text-right font-bold text-blue-600">
                    {item.total_required_qty.toLocaleString()}
                  </TableCell>
                  <TableCell>{item.uom}</TableCell>
                  <TableCell>{item.vendor_name || item.vendor_raw || '-'}</TableCell>
                </TableRow>
              ))}
              {data.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                    선택한 날짜에 계산된 부품 소요량이 없습니다.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </div>
  );
}
