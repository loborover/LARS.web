import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/table';
import { Button } from '../../components/ui/button';

export default function EfficiencyPage() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['efficiency', dateFrom, dateTo],
    queryFn: async () => {
      const params: any = {};
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      const res = await apiClient.get('/efficiency', { params });
      return res.data;
    }
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">효율표</h1>
        <Button variant="outline" onClick={() => window.location.href = '/import'}>Import</Button>
      </div>

      <div className="bg-white p-4 rounded shadow flex space-x-4 items-end">
        <div>
          <label className="block text-sm text-gray-500 mb-1">From</label>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="border p-2 rounded" />
        </div>
        <div>
          <label className="block text-sm text-gray-500 mb-1">To</label>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="border p-2 rounded" />
        </div>
      </div>

      {isLoading ? (
        <div>Loading...</div>
      ) : (
        <div className="bg-white rounded shadow overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>작업자</TableHead>
                <TableHead>품명</TableHead>
                <TableHead>날짜</TableHead>
                <TableHead className="text-right">목표</TableHead>
                <TableHead className="text-right">실적</TableHead>
                <TableHead className="text-right">달성률</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.map((row: any, idx: number) => (
                <TableRow key={idx}>
                  <TableCell>{row.worker_name}</TableCell>
                  <TableCell>{row.item_description}</TableCell>
                  <TableCell>{row.recorded_date}</TableCell>
                  <TableCell className="text-right">{row.target_qty}</TableCell>
                  <TableCell className="text-right">{row.actual_qty}</TableCell>
                  <TableCell className="text-right font-bold text-blue-600">
                    {row.efficiency_rate !== null ? `${(row.efficiency_rate * 100).toFixed(1)}%` : '-'}
                  </TableCell>
                </TableRow>
              ))}
              {!data?.length && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-gray-500">데이터가 없습니다.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
