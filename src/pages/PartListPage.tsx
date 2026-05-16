import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/table';
import { Button } from '../../components/ui/button';
import { TutorialBox } from '../components/TutorialBox';
import { useColumnFilter } from '../hooks/useColumnFilter';
import { FilterableHeader } from '../components/FilterableHeader';
import { Calendar, Download, XCircle } from 'lucide-react';

export default function PartListPage() {
  const [planDate, setPlanDate] = useState(new Date().toISOString().split('T')[0]);
  
  const { data, isLoading } = useQuery({
    queryKey: ['pl', planDate],
    queryFn: async () => {
      const res = await apiClient.get('/pl', { params: { plan_date: planDate } });
      return res.data;
    },
    enabled: !!planDate
  });

  const filterProps = useColumnFilter(data?.items ?? []);
  const { filtered, hasAnyFilter, clearAll } = filterProps;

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
    <div className="flex flex-col h-full">
      {/* Sticky 머릿말 */}
      <div className="sticky top-0 z-20 bg-gray-50 pb-3 space-y-3">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Part List (소요자재목록)</h1>
          <div className="flex gap-2">
            {hasAnyFilter && (
              <Button variant="ghost" size="sm" onClick={clearAll} className="text-red-500 hover:text-red-700 font-bold flex gap-1 items-center">
                <XCircle size={14} /> 필터 초기화
              </Button>
            )}
            <Button 
              onClick={handleExport} 
              disabled={!data || data.items.length === 0}
              className="flex gap-2"
            >
              <Download size={18} />
              Excel 다운로드
            </Button>
          </div>
        </div>

        <TutorialBox pageKey="part-list">
          선택한 날짜의 투입 계획(Target 기준)에 필요한 자재들의 총 소요량입니다. 컬럼 헤더의 필터 버튼으로 특정 자재를 빠르게 찾을 수 있습니다.
        </TutorialBox>

        <div className="bg-white p-4 rounded-xl shadow-sm border flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 ml-1 uppercase tracking-wider flex items-center gap-1">
                <Calendar size={10} /> 계획 일자
              </label>
              <input 
                type="date" 
                value={planDate} 
                onChange={(e) => setPlanDate(e.target.value)} 
                className="flex h-9 w-[180px] rounded-md border border-input bg-background px-3 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {data && (
              <div className="text-xs text-gray-400 font-medium self-end mb-1">
                총 {data.items.length}종 자재 / {filtered.length}종 표시
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 스크롤 콘텐츠 */}
      <div className="flex-1 min-h-0 mt-2">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : data ? (
          <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
            <div className="max-h-[calc(100vh-250px)] overflow-auto">
              <table className="w-full text-sm border-collapse">
                <thead className="sticky top-0 z-10 shadow-sm">
                  <tr>
                    <FilterableHeader label="품번"   field="part_number" {...filterProps} className="w-48" />
                    <FilterableHeader label="품명"   field="description" {...filterProps} />
                    <th className="px-3 py-2 text-right text-[11px] font-black text-gray-400 uppercase bg-gray-50 border-b w-32">소요량</th>
                    <th className="px-3 py-2 text-center text-[11px] font-black text-gray-400 uppercase bg-gray-50 border-b w-20">단위</th>
                    <FilterableHeader label="협력사" field="vendor_raw"  {...filterProps} className="w-48" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filtered.map((item: any, idx: number) => (
                    <TableRow key={idx} className="hover:bg-blue-50/20 transition-colors group">
                      <TableCell className="font-bold text-blue-600 font-mono text-xs">{item.part_number}</TableCell>
                      <TableCell className="text-xs truncate max-w-md" title={item.description}>{item.description}</TableCell>
                      <TableCell className="text-right font-black text-blue-700 font-mono">
                        {item.total_required_qty.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-center text-[10px] text-gray-400 font-bold uppercase">{item.uom}</TableCell>
                      <TableCell className="text-[11px] text-gray-500">
                         {item.vendor_name || item.vendor_raw || '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center py-32 text-gray-400">
                        <div className="flex flex-col items-center gap-2">
                          <XCircle size={40} className="text-gray-100" />
                          <p>소요 자재 내역이 없거나 필터 결과가 없습니다.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
