import { useEffect, useState, useRef } from 'react';
import { apiClient } from '../api/client';

interface TaskStatus {
  id: string;
  label: string;
  status: 'idle' | 'running' | 'done' | 'failed';
  progress: number;
  total: number;
  processed: number;
  error: string | null;
  started_at: string | null;
  finished_at: string | null;
}

export function BackgroundMonitor() {
  const [tasks, setTasks] = useState<TaskStatus[]>([]);
  const [hiddenTasks, setHiddenTasks] = useState<Set<string>>(new Set());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hideTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const poll = async () => {
    try {
      const res = await apiClient.get('/background/status');
      const data: TaskStatus[] = res.data;
      setTasks(data);

      // 완료/실패 태스크는 5초 후 자동 숨김
      for (const task of data) {
        if ((task.status === 'done' || task.status === 'failed') && !hideTimers.current.has(task.id) && !hiddenTasks.has(task.id)) {
          const timer = setTimeout(() => {
            setHiddenTasks((prev) => new Set([...prev, task.id]));
            hideTimers.current.delete(task.id);
          }, 5000);
          hideTimers.current.set(task.id, timer);
        }
        // running 상태로 돌아오면 숨김 해제
        if (task.status === 'running') {
          setHiddenTasks((prev) => {
            const next = new Set(prev);
            next.delete(task.id);
            return next;
          });
          const existing = hideTimers.current.get(task.id);
          if (existing) {
            clearTimeout(existing);
            hideTimers.current.delete(task.id);
          }
        }
      }
    } catch { /* ignore */ }
  };

  useEffect(() => {
    poll();
    intervalRef.current = setInterval(poll, 2000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      hideTimers.current.forEach(clearTimeout);
    };
  }, []);

  // idle이거나 숨겨진 태스크 제외
  const visibleTasks = tasks.filter(
    (t) => t.status !== 'idle' && !hiddenTasks.has(t.id)
  );

  if (visibleTasks.length === 0) return null;

  return (
    <div className="mx-2 mb-2 space-y-1.5">
      {visibleTasks.map((task) => (
        <div
          key={task.id}
          className="p-2.5 bg-gray-800 rounded-lg text-xs text-white border border-gray-700 shadow"
        >
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-gray-200">{task.label}</span>
            {task.status === 'running' && (
              <span className="text-blue-400 text-[10px]">{task.progress}%</span>
            )}
          </div>

          {task.status === 'running' && (
            <>
              <div className="w-full bg-gray-600 rounded-full h-1 mb-1">
                <div
                  className="bg-blue-400 h-1 rounded-full transition-all duration-500"
                  style={{ width: `${task.progress}%` }}
                />
              </div>
              {task.total > 0 && (
                <div className="text-gray-500 text-[10px]">
                  {task.processed.toLocaleString()} / {task.total.toLocaleString()}
                </div>
              )}
            </>
          )}

          {task.status === 'done' && (
            <div className="flex items-center gap-1 text-green-400 font-bold">
              <span>✓</span><span>Complete</span>
            </div>
          )}

          {task.status === 'failed' && (
            <div className="text-red-400">
              ✕ {task.error ?? 'Failed'}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
