import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/table';
import { OneClickSolution } from '../components/dashboard/OneClickSolution';

export default function DashboardPage() {
  const { data, refetch } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: async () => {
      const res = await apiClient.get('/dashboard/summary');
      return res.data;
    }
  });

  useEffect(() => {
    const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${wsProto}//${window.location.host}/ws/dashboard`);
    ws.onmessage = () => {
      // Whenever server broadcasts an event, we refetch the dashboard
      refetch();
    };
    return () => ws.close();
  }, [refetch]);

  if (!data) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <OneClickSolution />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-500 font-medium">총 BOM 모델</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{data.total_bom_models}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-500 font-medium">추적 대상 IT품목</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{data.total_it_items}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-500 font-medium">수급 부족(Shortage) 건수</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">{data.shortage_count}</div>
          </CardContent>
        </Card>
      </div>

      <div className="bg-white p-4 rounded shadow mt-6">
        <h2 className="text-lg font-semibold mb-4">최근 Import 내역</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>파일명</TableHead>
              <TableHead>대상</TableHead>
              <TableHead>상태</TableHead>
              <TableHead>완료 일시</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.recent_imports.map((imp: any, idx: number) => (
              <TableRow key={idx}>
                <TableCell>{imp.source_name}</TableCell>
                <TableCell className="uppercase">{imp.target_table}</TableCell>
                <TableCell>
                  <span className={`px-2 py-1 rounded text-xs ${imp.status === 'success' ? 'bg-green-100 text-green-800' : imp.status === 'failed' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>
                    {imp.status}
                  </span>
                </TableCell>
                <TableCell>{imp.finished_at ? new Date(imp.finished_at).toLocaleString() : '-'}</TableCell>
              </TableRow>
            ))}
            {data.recent_imports.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-4 text-gray-500">최근 내역이 없습니다.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
