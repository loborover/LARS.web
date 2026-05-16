import { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Button } from '../../components/ui/button';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/table';
import { RebuildProgress } from '../components/items/RebuildProgress';
import { BomUsageModal } from '../components/items/BomUsageModal';
import { TutorialBox } from '../components/TutorialBox';
import { useColumnFilter } from '../hooks/useColumnFilter';
import { FilterableHeader } from '../components/FilterableHeader';
import { Search, XCircle } from 'lucide-react';

type VendorTab = 'purchased' | 'inhouse';

export default function ItemMasterPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [vendorTab, setVendorTab] = useState<VendorTab>('inhouse');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: items = [], isLoading } = useQuery<any[]>({
    queryKey: ['it-items', debouncedSearch],
    queryFn: async () => {
      const res = await apiClient.get('/items', { params: { search: debouncedSearch } });
      return res.data;
    }
  });

  // 1. Vendor 탭 필터링
  const vendorFiltered = useMemo(() => {
    return items.filter(item =>
      vendorTab === 'purchased' ? !!item.vendor_raw : !item.vendor_raw
    );
  }, [items, vendorTab]);

  // 2. 컬럼 필터 시스템
  const filterProps = useColumnFilter(vendorFiltered);
  const { filtered: displayItems, hasAnyFilter, clearAll } = filterProps;

  return (
    <div className="flex flex-col h-full">
      {/* Sticky 머릿말 */}
      <div className="sticky top-0 z-20 bg-gray-50 pb-3 space-y-3">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Item Master (품목마스터)</h1>
          <RebuildProgress />
        </div>

        <TutorialBox pageKey="item-master">
          BOM Import 후 자동으로 품목이 등록됩니다. '구매품'은 Vendor 정보가 있는 자재이며, '사내생산품'은 공정에서 직접 조립되는 품목입니다.
        </TutorialBox>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex bg-white rounded-lg shadow-sm border p-1 w-fit">
              <button
                onClick={() => { setVendorTab('purchased'); filterProps.clearAll(); }}
                className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-all ${
                  vendorTab === 'purchased'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                구매품 <span className="text-[10px] opacity-70 ml-1">(Vendor 있음)</span>
              </button>
              <button
                onClick={() => { setVendorTab('inhouse'); filterProps.clearAll(); }}
                className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-all ${
                  vendorTab === 'inhouse'
                    ? 'bg-gray-700 text-white shadow'
                    : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                사내생산품 <span className="text-[10px] opacity-70 ml-1">(Vendor 없음)</span>
              </button>
            </div>
            <span className="text-xs text-gray-400 font-medium">
              {vendorFiltered.length}건 / 표시 {displayItems.length}건
            </span>
            {hasAnyFilter && (
              <button 
                onClick={clearAll}
                className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700 font-bold ml-2 bg-red-50 px-2 py-1 rounded"
              >
                <XCircle size={12} />
                필터 초기화
              </button>
            )}
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="전체 검색 (품번/품명)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-4 py-1.5 border rounded-md w-64 focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs shadow-sm bg-white"
            />
          </div>
        </div>

        {vendorTab === 'inhouse' && (
          <div className="bg-yellow-50 border border-yellow-200 rounded p-2 text-[11px] text-yellow-800">
            <b>INFO:</b> 사내생산품은 Vendor 정보가 없는 품목입니다. 일반적으로 구매 관리가 필요하지 않으나 BOM 구성에는 포함됩니다.
          </div>
        )}
      </div>

      {/* 스크롤 콘텐츠 */}
      <div className="flex-1 min-h-0 mt-2">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
            <div className="max-h-[calc(100vh-320px)] overflow-auto">
              <table className="w-full text-sm border-collapse">
                <thead className="sticky top-0 z-10 shadow-sm">
                  <tr>
                    <FilterableHeader label="Lv"  field="level"       {...filterProps} className="w-16" align="center" />
                    <FilterableHeader label="품번"   field="part_number" {...filterProps} className="w-48" />
                    <FilterableHeader label="품명"   field="description" {...filterProps} />
                    <FilterableHeader label="협력사" field="vendor_name" {...filterProps} className="w-48" />
                    <th className="px-3 py-2 text-left text-[11px] font-black text-gray-400 uppercase bg-gray-50 border-b w-24">상태</th>
                    <th className="px-3 py-2 text-center text-[11px] font-black text-gray-400 uppercase bg-gray-50 border-b w-28">조회</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {displayItems.map((item: any) => (
                    <TableRow key={item.id} className="hover:bg-blue-50/20 transition-colors">
                      <TableCell className="text-center font-mono text-xs text-gray-500">{item.level}</TableCell>
                      <TableCell className="font-bold text-blue-600 font-mono text-xs">{item.part_number}</TableCell>
                      <TableCell className="max-w-md truncate text-xs" title={item.description}>{item.description}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-[11px]">{item.vendor_name || item.vendor_raw || '-'}</span>
                          {item.vendor_name && <span className="text-[9px] text-gray-400 truncate w-32">{item.vendor_raw}</span>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${item.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                          {item.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <Button variant="ghost" size="sm" className="h-7 text-[10px] font-bold" onClick={() => { setSelectedItem(item); setModalOpen(true); }}>
                          사용처 조회
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {displayItems.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-32 text-gray-400">
                        <div className="flex flex-col items-center gap-2">
                          <Search size={40} className="text-gray-100" />
                          <p>검색 및 필터 결과가 없습니다.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Usage Modal */}
      <BomUsageModal
        item={selectedItem}
        open={modalOpen}
        onClose={() => { setSelectedItem(null); setModalOpen(false); }}
      />
    </div>
  );
}
