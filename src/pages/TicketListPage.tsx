import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client';

const STATUS_LABELS: Record<string, string> = {
  open: '열림',
  in_progress: '진행 중',
  resolved: '완료',
};

const STATUS_COLORS: Record<string, string> = {
  open: 'bg-yellow-100 text-yellow-800',
  in_progress: 'bg-blue-100 text-blue-800',
  resolved: 'bg-green-100 text-green-800',
};

const PRIORITY_COLORS: Record<string, string> = {
  urgent: 'bg-red-600 text-white',
  high: 'bg-orange-500 text-white',
  normal: 'bg-gray-200 text-gray-700',
  low: 'bg-gray-100 text-gray-500',
};

export default function TicketListPage() {
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showCreate, setShowCreate] = useState(false);
  const [newTicket, setNewTicket] = useState({ title: '', description: '', priority: 'normal', category: '' });
  const queryClient = useQueryClient();

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ['tickets', statusFilter],
    queryFn: async () => {
      const params: any = {};
      if (statusFilter) params.status = statusFilter;
      const res = await apiClient.get('/tickets', { params });
      return res.data;
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiClient.put(`/tickets/${id}`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tickets'] }),
  });

  const createMutation = useMutation({
    mutationFn: () => apiClient.post('/tickets', newTicket),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      setShowCreate(false);
      setNewTicket({ title: '', description: '', priority: 'normal', category: '' });
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">티켓 관리</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
        >
          + 새 티켓
        </button>
      </div>

      {/* 필터 */}
      <div className="flex gap-2">
        {['', 'open', 'in_progress', 'resolved'].map(s => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1 rounded-full text-sm ${statusFilter === s ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}
          >
            {s === '' ? '전체' : STATUS_LABELS[s]}
          </button>
        ))}
      </div>

      {/* 티켓 목록 */}
      {isLoading ? (
        <div className="text-center py-10 text-gray-400">로딩 중...</div>
      ) : tickets.length === 0 ? (
        <div className="text-center py-10 text-gray-400">티켓이 없습니다.</div>
      ) : (
        <div className="space-y-3">
          {tickets.map((t: any) => (
            <div key={t.id} className="bg-white rounded-lg shadow p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-gray-400">#{t.id}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PRIORITY_COLORS[t.priority] || PRIORITY_COLORS.normal}`}>
                      {t.priority}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[t.status]}`}>
                      {STATUS_LABELS[t.status]}
                    </span>
                    {t.created_by_agent && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                        🤖 자동 생성
                      </span>
                    )}
                    {t.category && (
                      <span className="text-xs text-gray-500">[{t.category}]</span>
                    )}
                  </div>
                  <p className="font-medium mt-1">{t.title}</p>
                  {t.description && (
                    <p className="text-sm text-gray-500 mt-1 whitespace-pre-line">{t.description}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-2">{new Date(t.created_at).toLocaleString('ko-KR')}</p>
                </div>
                {/* 상태 변경 버튼 */}
                <div className="flex flex-col gap-1 shrink-0">
                  {t.status === 'open' && (
                    <button
                      onClick={() => updateMutation.mutate({ id: t.id, status: 'in_progress' })}
                      className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                    >
                      진행 시작
                    </button>
                  )}
                  {t.status === 'in_progress' && (
                    <button
                      onClick={() => updateMutation.mutate({ id: t.id, status: 'resolved' })}
                      className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200"
                    >
                      완료 처리
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 티켓 생성 모달 */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <h2 className="text-lg font-bold mb-4">새 티켓 생성</h2>
            <div className="space-y-3">
              <input
                placeholder="제목 *"
                value={newTicket.title}
                onChange={e => setNewTicket(p => ({ ...p, title: e.target.value }))}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <textarea
                placeholder="상세 내용"
                value={newTicket.description}
                onChange={e => setNewTicket(p => ({ ...p, description: e.target.value }))}
                className="w-full border rounded-lg px-3 py-2 text-sm"
                rows={3}
              />
              <div className="flex gap-2">
                <select
                  value={newTicket.priority}
                  onChange={e => setNewTicket(p => ({ ...p, priority: e.target.value }))}
                  className="border rounded-lg px-3 py-2 text-sm"
                >
                  <option value="low">낮음</option>
                  <option value="normal">보통</option>
                  <option value="high">높음</option>
                  <option value="urgent">긴급</option>
                </select>
                <input
                  placeholder="카테고리"
                  value={newTicket.category}
                  onChange={e => setNewTicket(p => ({ ...p, category: e.target.value }))}
                  className="flex-1 border rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => createMutation.mutate()}
                disabled={!newTicket.title || createMutation.isPending}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50"
              >
                {createMutation.isPending ? '생성 중...' : '생성'}
              </button>
              <button
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm"
              >
                취소
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
