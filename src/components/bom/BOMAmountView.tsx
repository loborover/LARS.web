import { useState, useMemo } from 'react';
import { Search } from 'lucide-react';
import React from 'react';

interface BomAmountItem {
  part_number: string;
  description?: string;
  uom: string;
  total_qty: number;
  vendor_raw?: string;
  supply_type?: string;
  occurrence_count: number;
}

interface BomAmountViewProps {
  items: BomAmountItem[];
}

export function BOMAmountView({ items }: BomAmountViewProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter(
      (i) =>
        i.part_number.toLowerCase().includes(q) ||
        (i.description ?? '').toLowerCase().includes(q) ||
        (i.vendor_raw ?? '').toLowerCase().includes(q)
    );
  }, [items, search]);

  const grandTotal = filtered.reduce((s, i) => s + i.total_qty, 0);

  return (
    <div className="flex flex-col h-full">
      {/* 검색 바 */}
      <div className="flex items-center justify-between gap-4 mb-4 shrink-0">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="품번, 품명, 협력사로 검색..."
            className="pl-9 pr-8 py-1.5 w-full border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white shadow-sm"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-600"
            >
              ✕
            </button>
          )}
        </div>
        <span className="text-xs text-gray-400 font-medium">
          {filtered.length}개 고유 품번 (대체품 제외)
        </span>
      </div>

      {/* 테이블 */}
      <div className="flex-1 overflow-auto border rounded-xl bg-white shadow-inner">
        <table className="w-full min-w-[700px] text-xs border-collapse relative">
          <thead className="sticky top-0 bg-gray-100 z-10 shadow-sm">
            <tr className="border-b">
              <th className="px-3 py-2 text-left text-[11px] font-bold text-gray-500 whitespace-nowrap">품번 (Part Number)</th>
              <th className="px-3 py-2 text-left text-[11px] font-bold text-gray-500">품명 (Description)</th>
              <th className="px-3 py-2 text-right text-[11px] font-bold text-gray-500 whitespace-nowrap">소요량</th>
              <th className="px-3 py-2 text-center text-[11px] font-bold text-gray-500">UOM</th>
              <th className="px-3 py-2 text-center text-[11px] font-bold text-gray-500 whitespace-nowrap">등장횟수</th>
              <th className="px-3 py-2 text-center text-[11px] font-bold text-gray-500">공급유형</th>
              <th className="px-3 py-2 text-left text-[11px] font-bold text-gray-500">협력사</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((item, idx) => (
              <tr key={item.part_number} className={`hover:bg-blue-50/40 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                <td className="px-3 py-1.5 font-mono font-semibold text-gray-800 whitespace-nowrap">{item.part_number}</td>
                <td className="px-3 py-1.5 text-gray-600 max-w-xs truncate" title={item.description}>
                  {item.description || '-'}
                </td>
                <td className="px-3 py-1.5 text-right font-bold text-gray-900 font-mono">
                  {item.total_qty % 1 === 0
                    ? item.total_qty.toLocaleString()
                    : item.total_qty.toFixed(4)}
                </td>
                <td className="px-3 py-1.5 text-center text-gray-500">{item.uom}</td>
                <td className="px-3 py-1.5 text-center">
                  {item.occurrence_count > 1 ? (
                    <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full text-[10px] font-bold">
                      ×{item.occurrence_count}
                    </span>
                  ) : (
                    <span className="text-gray-300">1</span>
                  )}
                </td>
                <td className="px-3 py-1.5 text-center">
                  {item.supply_type && (
                    <span className="bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded text-[9px] font-medium uppercase">
                      {item.supply_type}
                    </span>
                  )}
                </td>
                <td className="px-3 py-1.5 text-gray-500 max-w-[150px] truncate" title={item.vendor_raw}>
                  {item.vendor_raw || '-'}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-20 text-gray-300 text-sm">
                  검색 결과가 없습니다.
                </td>
              </tr>
            )}
          </tbody>
          {filtered.length > 0 && (
            <tfoot className="sticky bottom-0 bg-gray-900 text-white z-10">
              <tr className="font-bold">
                <td colSpan={2} className="px-3 py-2.5 text-right text-[10px] uppercase tracking-wider">
                  Grand Total ({filtered.length} Parts)
                </td>
                <td className="px-3 py-2.5 text-right font-mono text-sm text-blue-300">
                  {grandTotal % 1 === 0 ? grandTotal.toLocaleString() : grandTotal.toFixed(4)}
                </td>
                <td colSpan={4} />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <div className="mt-3 text-[10px] text-gray-400 border-t pt-2 shrink-0">
        * 소요량은 제품 1대 기준. 동일 품번이 BOM 여러 위치에 사용될 경우 합산됨. 대체품(S)은 제외.
      </div>
    </div>
  );
}
