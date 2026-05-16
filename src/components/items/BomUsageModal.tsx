import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { Button } from '../ui/button';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../ui/table';

interface Props {
  item: any;
  open: boolean;
  onClose: () => void;
}

export function BomUsageModal({ item, open, onClose }: Props) {
  const { data: usage, isLoading } = useQuery({
    queryKey: ['bom-usage', item?.id],
    queryFn: async () => {
      const res = await apiClient.get(`/items/${item.id}/bom-usage`);
      return res.data;
    },
    enabled: !!item && open
  });

  if (!open || !item) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div 
        className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[80vh] flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 border-b flex justify-between items-center bg-gray-50">
          <div>
            <h2 className="text-xl font-bold text-gray-900">{item.part_number} 사용처 조회</h2>
            <p className="text-sm text-gray-500 mt-1">{item.description}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-auto p-6">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : usage && usage.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="bg-gray-50">상위 모델 코드 / 품명</TableHead>
                  <TableHead className="text-right bg-gray-50">BOM 소요량</TableHead>
                  <TableHead className="bg-gray-50">사용 위치 (Paths)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {usage.map((u: any, idx: number) => (
                  <TableRow key={idx}>
                    <TableCell>
                      <div className="font-bold text-blue-700">{u.model_code}</div>
                      <div className="text-xs text-gray-500 truncate max-w-[300px]">{u.model_description || '-'}</div>
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {u.bom_qty.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {u.paths.map((p: string, i: number) => (
                          <span key={i} className="px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded text-[10px] border border-gray-200">
                            {p} (Lv.{u.levels[i]})
                          </span>
                        ))}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12 text-gray-500 italic">
              현재 BOM에서 사용되지 않는 품목입니다.
            </div>
          )}
        </div>

        <div className="p-4 border-t bg-gray-50 flex justify-end">
          <Button onClick={onClose}>닫기</Button>
        </div>
      </div>
    </div>
  );
}
