import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import React from 'react';

interface StatusData {
  db: 'ok' | 'error';
  ai: 'ok' | 'error';
}

interface Props {
  collapsed?: boolean;
}

export function SystemStatusBar({ collapsed }: Props) {
  const [status, setStatus] = useState<StatusData | null>(null);
  const [now, setNow] = useState(new Date());

  // 시스템 시간 (매 초 갱신)
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // 헬스 체크 (30초마다)
  useEffect(() => {
    const check = async () => {
      try {
        const res = await apiClient.get('/health/status');
        setStatus(res.data);
      } catch {
        setStatus({ db: 'error', ai: 'error' });
      }
    };
    check();
    const timer = setInterval(check, 30000);
    return () => clearInterval(timer);
  }, []);

  const dot = (ok: boolean) => (
    <span
      className={`inline-block w-1.5 h-1.5 rounded-full ${ok ? 'bg-green-400' : 'bg-red-500'} shadow-[0_0_4px_rgba(74,222,128,0.5)]`}
    />
  );

  const timeStr = now.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

  return (
    <div className={`px-3 py-2 border-t border-gray-800 bg-gray-950 flex items-center shrink-0 ${
      collapsed ? 'justify-center gap-1.5' : 'justify-between gap-2'
    }`}>
      {/* DB / AI 상태 */}
      <div className="flex items-center gap-2">
        <span className="flex items-center gap-1" title={`Database Status: ${status?.db === 'ok' ? 'Online' : 'Offline'}`}>
          {dot(status?.db === 'ok')}
          {!collapsed && <span className="text-[9px] text-gray-500 font-bold font-mono tracking-tighter">DB</span>}
        </span>
        <span className="flex items-center gap-1" title={`AI Service Status: ${status?.ai === 'ok' ? 'Ready' : 'Unavailable'}`}>
          {dot(status?.ai === 'ok')}
          {!collapsed && <span className="text-[9px] text-gray-500 font-bold font-mono tracking-tighter">AI</span>}
        </span>
      </div>
      
      {/* 시스템 시간 */}
      {!collapsed && (
        <span className="text-[9px] text-gray-500 font-mono tabular-nums font-medium tracking-tight">
          {timeStr}
        </span>
      )}
    </div>
  );
}
