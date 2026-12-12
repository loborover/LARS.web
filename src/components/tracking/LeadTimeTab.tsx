// 구간(출발→도착)별 소요시간 통계. 완료된 이동만 셉니다.
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { formatDuration, trackingApi } from '../../api/tracking';
import { Field, inputCls, tdCls, thCls } from './common';

export default function LeadTimeTab() {
  const { data: types = [] } = useQuery({ queryKey: ['tracking', 'container-types'], queryFn: () => trackingApi.containerTypes() });
  const [typeId, setTypeId] = useState<number | ''>('');
  const [since, setSince] = useState('');
  const [until, setUntil] = useState('');
  const params = {
    container_type_id: typeId || undefined,
    since: since ? new Date(`${since}T00:00:00`).toISOString() : undefined,
    until: until ? new Date(`${until}T23:59:59`).toISOString() : undefined,
  };
  const { data: rows = [], isLoading } = useQuery({ queryKey: ['tracking', 'lead-times', params], queryFn: () => trackingApi.leadTimes(params) });
  const maxAvg = Math.max(1, ...rows.map((r) => r.avg_sec));

  return (
    <div className="space-y-4">
      <div className="bg-white rounded shadow p-4 grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
        <Field label="용기 종류"><select className={inputCls} value={typeId} onChange={(e) => setTypeId(e.target.value ? Number(e.target.value) : '')}>
          <option value="">전체</option>{types.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.code})</option>)}</select></Field>
        <Field label="출발일 시작"><input type="date" className={inputCls} value={since} onChange={(e) => setSince(e.target.value)} /></Field>
        <Field label="출발일 끝"><input type="date" className={inputCls} value={until} onChange={(e) => setUntil(e.target.value)} /></Field>
      </div>
      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full">
          <thead><tr>
            <th className={thCls}>출발</th><th className={thCls}>도착</th><th className={`${thCls} text-right`}>건수</th>
            <th className={thCls}>평균</th><th className={thCls}>중앙값</th><th className={thCls}>90%</th><th className={thCls}>최소</th><th className={thCls}>최대</th>
          </tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.from_location_id}-${r.to_location_id}`} className="hover:bg-gray-50">
                <td className={tdCls}>{r.from_location_name ?? '-'} <span className="text-gray-400">({r.from_location_code ?? '-'})</span></td>
                <td className={tdCls}>{r.to_location_name} <span className="text-gray-400">({r.to_location_code})</span></td>
                <td className={`${tdCls} text-right`}>{r.count}</td>
                <td className={tdCls}>
                  <div className="flex items-center gap-2">
                    <div className="h-2 bg-blue-500 rounded" style={{ width: `${Math.max(4, (r.avg_sec / maxAvg) * 120)}px` }} />
                    <span>{formatDuration(r.avg_sec)}</span>
                  </div>
                </td>
                <td className={tdCls}>{formatDuration(r.median_sec)}</td>
                <td className={tdCls}>{formatDuration(r.p90_sec)}</td>
                <td className={tdCls}>{formatDuration(r.min_sec)}</td>
                <td className={tdCls}>{formatDuration(r.max_sec)}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={8} className="text-center text-sm text-gray-400 py-10">{isLoading ? '불러오는 중…' : '완료된 이동 기록이 없습니다.'}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
