import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Button } from '../../components/ui/button';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/table';

export default function ItemMasterPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: items, isLoading, refetch } = useQuery({
    queryKey: ['it-items', debouncedSearch],
    queryFn: async () => {
      const res = await apiClient.get('/items', { params: { search: debouncedSearch } });
      return res.data;
    }
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Item Master (품목마스터)</h1>
      </div>
      
      <div className="bg-blue-50 border-l-4 border-blue-500 text-blue-700 p-4 rounded mb-4 shadow-sm" role="alert">
        <p className="font-bold mb-1">ℹ️ ItemMaster 자동 갱신 안내</p>
        <p className="text-sm">ItemMaster는 BOM 데이터에서 자동으로 생성됩니다. BOM을 Import하면 ItemMaster가 자동으로 갱신됩니다.</p>
        <div className="space-x-2">
          <Button variant="outline" onClick={() => window.location.href = '/import'}>일괄 Import</Button>
          <Button>+ 추가</Button>
        </div>
      </div>

      <div className="flex space-x-4 mb-4">
        <input
          type="text"
          placeholder="품번 또는 품명 검색..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="p-2 border rounded w-64 bg-white"
        />
      </div>

      {isLoading ? (
        <div>Loading...</div>
      ) : (
        <div className="bg-white rounded shadow overflow-x-auto max-h-[600px]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Level</TableHead>
                <TableHead>품번</TableHead>
                <TableHead>품명</TableHead>
                <TableHead>업체</TableHead>
                <TableHead>상태</TableHead>
                <TableHead>조회</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items?.map((item: any) => (
                <TableRow key={item.id}>
                  <TableCell>{item.level}</TableCell>
                  <TableCell className="font-medium text-blue-600">{item.part_number}</TableCell>
                  <TableCell>{item.description}</TableCell>
                  <TableCell>{item.vendor_raw}</TableCell>
                  <TableCell>{item.is_active ? '활성' : '비활성'}</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" onClick={() => alert('BOM 사용처 조회 (준비중)')}>
                      사용처 조회
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!items?.length && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                    검색 결과가 없습니다.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
