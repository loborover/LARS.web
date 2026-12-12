// 이동 이력 조회와 잘못 입력한 기록의 수정·취소
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import {
  errorMessage, formatDuration, formatTime, localInputToIso, Movement, parseServerTime, trackingApi,
} from '../../api/tracking';
import Modal from './Modal';
import UnitHistoryModal from './UnitHistoryModal';
import { btnDanger, btnOutline, btnPrimary, Field, inputCls, Notice, StatusBadge, tdCls, thCls } from './common';

function toLocalInput(s: string | null): string {
  const d = parseServerTime(s);
  if (!d) return '';
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function EditMovementModal({ m, onClose }: { m: Movement; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: locations = [] } = useQuery({ queryKey: ['tracking', 'locations'], queryFn: () => trackingApi.locations() });
  const [fromId, setFromId] = useState<number | ''>(m.from_location_id ?? '');
  const [toId, setToId] = useState<number>(m.to_location_id);
  const [departed, setDeparted] = useState(toLocalInput(m.departed_at));
  const [arrived, setArrived] = useState(toLocalInput(m.arrived_at));
  const [carrier, setCarrier] = useState(m.carrier ?? '');
  const [worker, setWorker] = useState(m.worker ?? '');
  const [note, setNote] = useState(m.note ?? '');
  const [err, setErr] = useState('');
  const save = useMutation({
    mutationFn: () => trackingApi.updateMovement(m.id, {
      from_location_id: fromId || undefined, to_location_id: toId,
      departed_at: localInputToIso(departed), arrived_at: arrived ? localInputToIso(arrived) : null,
      carrier: carrier || null, worker: worker || null, note: note || null,
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tracking'] }); onClose(); },
    onError: (e) => setErr(errorMessage(e)),
  });
  const cancel = useMutation({
    mutationFn: () => trackingApi.cancel(m.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tracking'] }); onClose(); },
    onError: (e) => setErr(errorMessage(e)),
  });
  const locOptions = locations.map((l) => <option key={l.id} value={l.id}>{l.floor ? `[${l.floor}] ` : ''}{l.name} ({l.code})</option>);
  return (
    <Modal title={`이동 기록 수정 · ${m.handling_unit_code}`} onClose={onClose}>
      <div className="space-y-3">
        {err && <Notice kind="error">{err}</Notice>}
        <div className="grid grid-cols-2 gap-2">
          <Field label="출발 위치"><select className={inputCls} value={fromId} onChange={(e) => setFromId(e.target.value ? Number(e.target.value) : '')}><option value="">-</option>{locOptions}</select></Field>
          <Field label="도착 위치"><select className={inputCls} value={toId} onChange={(e) => setToId(Number(e.target.value))}>{locOptions}</select></Field>
          <Field label="출발 시각"><input type="datetime-local" className={inputCls} value={departed} onChange={(e) => setDeparted(e.target.value)} /></Field>
          <Field label="도착 시각" hint="비우면 '이동 중'"><input type="datetime-local" className={inputCls} value={arrived} onChange={(e) => setArrived(e.target.value)} /></Field>
          <Field label="운반 수단"><input className={inputCls} value={carrier} onChange={(e) => setCarrier(e.target.value)} /></Field>
          <Field label="작업자"><input className={inputCls} value={worker} onChange={(e) => setWorker(e.target.value)} /></Field>
        </div>
        <Field label="메모"><input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <div className="flex justify-between">
          <button className={btnDanger} onClick={() => { if (window.confirm('이 기록을 취소할까요? 통계에서 빠집니다.')) cancel.mutate(); }}>기록 취소</button>
          <div className="space-x-2">
            <button className={btnOutline} onClick={onClose}>닫기</button>
            <button className={btnPrimary} disabled={save.isPending} onClick={() => save.mutate()}>저장</button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default function HistoryTab() {
  const { data: units = [] } = useQuery({ queryKey: ['tracking', 'units', 'all'], queryFn: () => trackingApi.units({ include_inactive: true }) });
  const { data: locations = [] } = useQuery({ queryKey: ['tracking', 'locations'], queryFn: () => trackingApi.locations() });
  const [unitId, setUnitId] = useState<number | ''>('');
  const [locationId, setLocationId] = useState<number | ''>('');
  const [status, setStatus] = useState('');
  const [since, setSince] = useState('');
  const [until, setUntil] = useState('');
  const [historyUnit, setHistoryUnit] = useState<number | null>(null);
  const [editing, setEditing] = useState<Movement | null>(null);

  const params = {
    handling_unit_id: unitId || undefined, location_id: locationId || undefined, status: status || undefined,
    since: since ? new Date(`${since}T00:00:00`).toISOString() : undefined,
    until: until ? new Date(`${until}T23:59:59`).toISOString() : undefined,
    limit: 500,
  };
  const { data: rows = [], isLoading } = useQuery({ queryKey: ['tracking', 'movements', params], queryFn: () => trackingApi.movements(params) });

  return (
    <div className="space-y-4">
      <div className="bg-white rounded shadow p-4 grid grid-cols-2 md:grid-cols-5 gap-3 items-end">
        <Field label="용기"><select className={inputCls} value={unitId} onChange={(e) => setUnitId(e.target.value ? Number(e.target.value) : '')}>
          <option value="">전체</option>{units.map((u) => <option key={u.id} value={u.id}>{u.code}</option>)}</select></Field>
        <Field label="위치(출발 또는 도착)"><select className={inputCls} value={locationId} onChange={(e) => setLocationId(e.target.value ? Number(e.target.value) : '')}>
          <option value="">전체</option>{locations.map((l) => <option key={l.id} value={l.id}>{l.name} ({l.code})</option>)}</select></Field>
        <Field label="상태"><select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">전체</option><option value="in_transit">이동 중</option><option value="completed">완료</option><option value="cancelled">취소</option></select></Field>
        <Field label="출발일 시작"><input type="date" className={inputCls} value={since} onChange={(e) => setSince(e.target.value)} /></Field>
        <Field label="출발일 끝"><input type="date" className={inputCls} value={until} onChange={(e) => setUntil(e.target.value)} /></Field>
      </div>

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full">
          <thead><tr>
            <th className={thCls}>용기</th><th className={thCls}>구간</th><th className={thCls}>출발</th><th className={thCls}>도착</th>
            <th className={thCls}>소요</th><th className={thCls}>운반·작업자</th><th className={thCls}>메모</th><th className={thCls}>상태</th><th className={thCls}></th>
          </tr></thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id} className="hover:bg-gray-50">
                <td className={tdCls}><button className="text-blue-600 hover:underline font-medium" onClick={() => setHistoryUnit(m.handling_unit_id)}>{m.handling_unit_code}</button></td>
                <td className={tdCls}>{m.from_location_code ?? '-'} → {m.to_location_code}</td>
                <td className={tdCls}>{formatTime(m.departed_at)}</td>
                <td className={tdCls}>{formatTime(m.arrived_at)}</td>
                <td className={tdCls}>{formatDuration(m.transit_sec)}</td>
                <td className={`${tdCls} text-gray-500`}>{[m.carrier, m.worker].filter(Boolean).join(' · ') || '-'}</td>
                <td className={`${tdCls} text-gray-500 max-w-[200px] truncate`} title={m.note ?? ''}>{m.note ?? ''}</td>
                <td className={tdCls}><StatusBadge status={m.status} /></td>
                <td className={tdCls}>{m.status !== 'cancelled' && (
                  <button className="text-gray-400 hover:text-gray-700" title="수정" onClick={() => setEditing(m)}><Pencil size={14} /></button>)}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={9} className="text-center text-sm text-gray-400 py-10">{isLoading ? '불러오는 중…' : '기록이 없습니다.'}</td></tr>}
          </tbody>
        </table>
      </div>
      {historyUnit != null && <UnitHistoryModal unitId={historyUnit} onClose={() => setHistoryUnit(null)} />}
      {editing && <EditMovementModal m={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
