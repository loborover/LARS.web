import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { Button } from '../ui/button';

export function OneClickSolution() {
  const [isOpen, setIsOpen] = useState(false);
  const [results, setResults] = useState<any>(null);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/psi/one-click');
      return res.data;
    },
    onSuccess: (data) => {
      setResults(data);
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      queryClient.invalidateQueries({ queryKey: ['psi-matrix-full'] });
    }
  });

  const handleStart = () => {
    setIsOpen(true);
    setResults(null);
    mutation.mutate();
  };

  const handleClose = () => {
    if (!mutation.isPending) {
      setIsOpen(false);
    }
  };

  return (
    <>
      <Button onClick={handleStart} className="bg-green-600 hover:bg-green-700 text-white font-bold">
        📋 하루 시작 (One-Click)
      </Button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 p-6">
            <h2 className="text-lg font-bold mb-4">일일 운영 자동화 진행 중</h2>
            
            <div className="space-y-4 py-4 min-h-[150px]">
              {mutation.isPending ? (
                <div className="flex flex-col items-center justify-center space-y-4 py-8">
                  <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-sm text-gray-500">각 단계를 순차적으로 실행하고 있습니다...</p>
                </div>
              ) : results ? (
                <div className="space-y-3">
                  {results.steps.map((step: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <span className="font-medium text-sm">Step {step.step}. {step.name}</span>
                      <div className="flex items-center space-x-2 text-sm">
                        {step.status === 'ok' ? (
                          <span className="text-green-600 font-bold">✅ 완료</span>
                        ) : (
                          <span className="text-red-600 font-bold" title={step.detail}>❌ 실패</span>
                        )}
                        <span className="text-xs text-gray-400 w-24 text-right truncate" title={step.detail}>
                          {step.detail || ''}
                        </span>
                      </div>
                    </div>
                  ))}
                  <div className="mt-4 text-right text-xs text-gray-400">
                    소요 시간: {results.elapsed_sec}초
                  </div>
                </div>
              ) : (
                <div className="text-red-500 text-center py-4">
                  오류가 발생했습니다.
                </div>
              )}
            </div>
            
            {!mutation.isPending && (
              <div className="flex justify-end mt-4">
                <Button onClick={handleClose}>닫기</Button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
