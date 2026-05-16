import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { Button } from '../ui/button';

export function RebuildProgress() {
  const queryClient = useQueryClient();

  const { data: status } = useQuery({
    queryKey: ['itemmaster-rebuild-status'],
    queryFn: async () => {
      const res = await apiClient.get('/items/rebuild/status');
      return res.data;
    },
    refetchInterval: (query) => {
      return query.state.data?.status === 'running' ? 2000 : false;
    }
  });

  const rebuildMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/items/rebuild');
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['itemmaster-rebuild-status'] });
    }
  });

  if (!status) return null;

  const isRunning = status.status === 'running';

  return (
    <div className="bg-white p-4 rounded-lg border shadow-sm flex items-center justify-between gap-4">
      <div className="flex-1">
        <div className="flex justify-between items-center mb-1">
          <span className="text-sm font-semibold text-gray-700">
            {isRunning ? '품목마스터 재구성 중...' : 
             status.status === 'done' ? '품목마스터 최신 상태' : 
             status.status === 'failed' ? '재구성 실패' : '품목마스터 관리'}
          </span>
          {isRunning && (
            <span className="text-xs text-blue-600 font-medium animate-pulse">
              {status.processed} / {status.total} ({status.progress}%)
            </span>
          )}
        </div>
        
        {isRunning ? (
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-500" 
              style={{ width: `${status.progress}%` }}
            />
          </div>
        ) : (
          <p className="text-xs text-gray-500">
            {status.status === 'done' 
              ? `최지막 완료: ${new Date(status.finished_at).toLocaleString()}` 
              : status.status === 'failed' 
                ? `에러: ${status.error}` 
                : 'BOM 변경사항이 있을 경우 수동으로 재구성을 트리거할 수 있습니다.'}
          </p>
        )}
      </div>

      <Button 
        variant={status.status === 'failed' ? 'destructive' : 'outline'}
        size="sm"
        onClick={() => rebuildMutation.mutate()}
        disabled={isRunning || rebuildMutation.isPending}
      >
        {isRunning ? '처리 중' : status.status === 'failed' ? '재시도' : '재구성 실행'}
      </Button>
    </div>
  );
}
