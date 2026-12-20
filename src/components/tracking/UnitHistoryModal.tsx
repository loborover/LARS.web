// 용기 한 개의 이동 이력: 구간별 소요시간과 도착 후 체류시간
import { useQuery } from '@tanstack/react-query';
import { formatDuration, formatTime, trackingApi } from '../../api/tracking';
import Modal from './Modal';
import { contentsText, StatusBadge, tdCls, thCls } from './common';

export default function UnitHistoryModal({ unitId, onClose }: { unitId: number; onClose: () => void }) {
  const { data, isLoading } = useQuery({ queryKey: ['tracking', 'unit-history', unitId], queryFn: () => trackingApi.unitHistory(unitId) });
  const u = data?.unit;
  const total = data?.movements.reduce((s, m) => s + (m.transit_sec ?? 0), 0) ?? 0;
  return (
    <Modal title={`용기 이력 · ${u?.code ?? ''}`} onClose={onClose} wide>
      {isLoading || !data ? <div className="text-sm text-gray-500">불러오는 중…</div> : (
        <div className="space-y-3">
          <div className="text-sm text-gray-600 flex flex-wrap gap-x-6 gap-y-1">
            <span>종류: <b>{u?.container_type_name}</b> ({u?.category ?? '-'})</span>
            <span>현재: <StatusBadge status={u?.status ?? ''} /> {u?.current_location_name ?? '-'}</span>
            <span>적재: {contentsText(u?.contents)}</span>
            <span>이동 {data.movements.length}회 · 총 이동시간 {formatDuration(total)}</span>
          </div>
          <div className="overflow-x-auto border rounded">
            <table className="w-full">
              <thead><tr>
                <th className={thCls}>#</th><th className={thCls}>구간</th><th className={thCls}>출발</th><th className={thCls}>도착</th>
                <th className={thCls}>소요</th><th className={thCls}>도착 후 체류</th><th className={thCls}>운반·작업자</th><th className={thCls}>상태</th>
              </tr></thead>
              <tbody>
                {data.movements.map((m, i) => (
                  <tr key={m.id}>
                    <td className={`${tdCls} text-gray-400`}>{i + 1}</td>
                    <td className={tdCls}>{m.from_location_name ?? '-'} → <b>{m.to_location_name}</b></td>
                    <td className={tdCls}>{formatTime(m.departed_at)}</td>
                    <td className={tdCls}>{formatTime(m.arrived_at)}</td>
                    <td className={tdCls}>{formatDuration(m.transit_sec)}</td>
                    <td className={tdCls}>{formatDuration(m.dwell_sec)}{m.dwell_ongoing ? ' (현재)' : ''}</td>
                    <td className={`${tdCls} text-gray-500`}>{[m.carrier, m.worker].filter(Boolean).join(' · ') || '-'}</td>
                    <td className={tdCls}><StatusBadge status={m.status} /></td>
                  </tr>
                ))}
                {!data.movements.length && <tr><td colSpan={8} className="text-center text-sm text-gray-400 py-8">이동 기록이 없습니다.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  );
}
