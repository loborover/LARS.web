import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Button } from '../../components/ui/button';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/table';

export default function BOMListPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: models, isLoading } = useQuery({
    queryKey: ['bom-models', debouncedSearch],
    queryFn: async () => {
      const res = await apiClient.get('/bom/models', { params: { search: debouncedSearch } });
      return res.data;
    }
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">BOM (자재명세서)</h1>
      </div>

      <div className="flex space-x-4 mb-4">
        <input
          type="text"
          placeholder="모델 코드 검색..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="p-2 border rounded w-64"
        />
      </div>

      {isLoading ? (
        <div>Loading...</div>
      ) : (
        <div className="bg-white rounded shadow overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>모델 코드</TableHead>
                <TableHead>설명</TableHead>
                <TableHead>버전</TableHead>
                <TableHead>작업</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {models?.map((model: any) => (
                <TableRow key={model.id}>
                  <TableCell className="font-medium">{model.model_code}</TableCell>
                  <TableCell>{model.description || '-'}</TableCell>
                  <TableCell>{model.version}</TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm" onClick={() => navigate(`/bom/${model.model_code}`)}>
                      상세보기
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!models?.length && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-gray-500">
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
