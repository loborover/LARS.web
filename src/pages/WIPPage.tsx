import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/table';
import { Button } from '../../components/ui/button';

export default function WIPPage() {
  const [locationCode, setLocationCode] = useState('');

  const { data: locations } = useQuery({
    queryKey: ['wip-locations'],
    queryFn: async () => {
      const res = await apiClient.get('/wip/locations');
      return res.data;
    }
  });

  const { data, isLoading } = useQuery({
    queryKey: ['wip', locationCode],
    queryFn: async () => {
      const params: any = {};
      if (locationCode) params.location_code = locationCode;
      const res = await apiClient.get('/wip', { params });
      return res.data;
    }
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">표준재공</h1>
        <Button variant="outline" onClick={() => window.location.href = '/import'}>Import</Button>
      </div>

      <div className="bg-white p-4 rounded shadow flex space-x-4 items-end">
        <div>
          <label className="block text-sm text-gray-500 mb-1">로케이션 필터</label>
          <select 
            value={locationCode} 
            onChange={(e) => setLocationCode(e.target.value)}
            className="border p-2 rounded min-w-[200px] bg-white"
          >
            <option value="">전체</option>
            {locations?.map((l: any) => (
              <option key={l.id} value={l.code}>{l.name} ({l.code})</option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div>Loading...</div>
      ) : (
        <div className="bg-white rounded shadow overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Location</TableHead>
                <TableHead>품번</TableHead>
                <TableHead>품명</TableHead>
                <TableHead className="text-right">표준재공(Target)</TableHead>
                <TableHead className="text-right">안전재고(Safety)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.map((row: any, idx: number) => (
                <TableRow key={idx}>
                  <TableCell className="font-medium">{row.location_code}</TableCell>
                  <TableCell>{row.item_part_number}</TableCell>
                  <TableCell>{row.item_description}</TableCell>
                  <TableCell className="text-right">{row.target_qty}</TableCell>
                  <TableCell className="text-right text-gray-500">{row.safety_stock ?? '-'}</TableCell>
                </TableRow>
              ))}
              {!data?.length && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-gray-500">데이터가 없습니다.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
