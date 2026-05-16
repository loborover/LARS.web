import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Button } from '../../components/ui/button';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/table';
import { RebuildProgress } from '../components/items/RebuildProgress';
import { BomUsageModal } from '../components/items/BomUsageModal';

export default function ItemMasterPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: items, isLoading } = useQuery({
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
      
      {/* Rebuild Progress Component */}
      <RebuildProgress />

      <div className="bg-blue-50 border-l-4 border-blue-500 text-blue-700 p-4 rounded shadow-sm" role="alert">
        <p className="font-bold mb-1">ℹ️ ItemMaster 자동 갱신 안내</p>
        <p className="text-sm">ItemMaster는 BOM 데이터에서 자동으로 생성됩니다. BOM을 Import하면 비동기적으로 재구성이 제안됩니다.</p>
        <div className="mt-2 space-x-2">
          <Button variant="outline" size="sm" onClick={() => window.location.href = '/import'}>BOM Import 페이지로 이동</Button>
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
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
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
                <TableHead className="text-center">조회</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items?.map((item: any) => (
                <TableRow key={item.id}>
                  <TableCell>{item.level}</TableCell>
                  <TableCell className="font-medium text-blue-600">{item.part_number}</TableCell>
                  <TableCell className="max-w-md truncate" title={item.description}>{item.description}</TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{item.vendor_name || item.vendor_raw || '-'}</span>
                      {item.vendor_name && <span className="text-[10px] text-gray-400 truncate w-32">{item.vendor_raw}</span>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${item.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {item.is_active ? '활성' : '비활성'}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <Button variant="ghost" size="sm" onClick={() => { setSelectedItem(item); setModalOpen(true); }}>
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

      {/* Usage Modal */}
      <BomUsageModal
        item={selectedItem}
        open={modalOpen}
        onClose={() => { setSelectedItem(null); setModalOpen(false); }}
      />
    </div>
  );
}
