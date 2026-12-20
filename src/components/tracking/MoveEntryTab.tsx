// 이동 입력: 출발(이동 중)만 먼저 기록하거나, 도착까지 한 번에 기록합니다. 이동 중 목록에서 도착 처리합니다.
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, Truck, XCircle } from 'lucide-react';
import {
  errorMessage, formatDuration, formatTime, localInputToIso, nowLocalInput, parseServerTime, trackingApi,
} from '../../api/tracking';
import { btnDanger, btnOutline, btnPrimary, contentsText, Field, inputCls, Notice, tdCls, thCls } from './common';

export default function MoveEntryTab() {
  const qc = useQueryClient();
  const { data: units = [] } = useQuery({ queryKey: ['tracking', 'units'], queryFn: () => trackingApi.units() });
  const { data: locations = [] } = useQuery({ queryKey: ['tracking', 'locations'], queryFn: () => trackingApi.locations() });
  const { data: inTransit = [] } = useQuery({
    queryKey: ['tracking', 'movements', 'in_transit'],
    queryFn: () => trackingApi.movements({ status: 'in_transit', limit: 500 }),
    refetchInterval: 30000,
  });

  const [unitQuery, setUnitQuery] = useState('');
  const [unitId, setUnitId] = useState<number | ''>('');
  const [fromId, setFromId] = useState<number | ''>('');
  const [toId, setToId] = useState<number | ''>('');
  const [departed, setDeparted] = useState(nowLocalInput());
  const [withArrival, setWithArrival] = useState(false);
  const [arrived, setArrived] = useState(nowLocalInput());
  const [carrier, setCarrier] = useState('');
  const [worker, setWorker] = useState(() => localStorage.getItem('tracking.worker') ?? '');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const unit = units.find((u) => u.id === unitId);
  const filteredUnits = useMemo(() => {
    const q = unitQuery.trim().toLowerCase();
    const list = units.filter((u) => u.status !== 'retired');
    return q ? list.filter((u) => u.code.toLowerCase().includes(q) || (u.container_type_name ?? '').toLowerCase().includes(q)) : list;
  }, [units, unitQuery]);

  const refresh = () => qc.invalidateQueries({ queryKey: ['tracking'] });

  const create = useMutation({
    mutationFn: () =>
      trackingApi.createMovement({
        handling_unit_id: unitId,
        from_location_id: fromId || undefined,
        to_location_id: toId,
        departed_at: localInputToIso(departed),
        arrived_at: withArrival ? localInputToIso(arrived) : undefined,
        carrier: carrier || undefined,
        worker: worker || undefined,
        note: note || undefined,
      }),
    onSuccess: (m) => {
      localStorage.setItem('tracking.worker', worker);
      setMsg({
        kind: 'ok',
        text: m.status === 'completed'
          ? `${m.handling_unit_code}: ${m.from_location_code} → ${m.to_location_code} 기록 완료 (소요 ${formatDuration(m.transit_sec)})`
          : `${m.handling_unit_code}: ${m.from_location_code} → ${m.to_location_code} 출발 기록. 도착하면 아래 목록에서 도착 처리해 주십시오.`,
      });
      setUnitId(''); setFromId(''); setToId(''); setNote('');
      setDeparted(nowLocalInput()); setArrived(nowLocalInput());
      refresh();
    },
    onError: (e) => setMsg({ kind: 'error', text: errorMessage(e) }),
  });

  const arrive = useMutation({
    mutationFn: (id: number) => trackingApi.arrive(id),
    onSuccess: (m) => { setMsg({ kind: 'ok', text: `${m.handling_unit_code} 도착 처리 (소요 ${formatDuration(m.transit_sec)})` }); refresh(); },
    onError: (e) => setMsg({ kind: 'error', text: errorMessage(e) }),
  });
  const cancel = useMutation({
    mutationFn: (id: number) => trackingApi.cancel(id),
    onSuccess: (m) => { setMsg({ kind: 'ok', text: `${m.handling_unit_code} 이동을 취소했습니다.` }); refresh(); },
    onError: (e) => setMsg({ kind: 'error', text: errorMessage(e) }),
  });

  const canSubmit = !!unitId && !!toId && !create.isPending && unit?.status !== 'in_transit';
  const now = Date.now();

  return (
    <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
      <div className="xl:col-span-2 bg-white rounded shadow p-4 space-y-3">
        <h2 className="font-semibold flex items-center gap-2"><Truck size={18} /> 이동 기록</h2>
        {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}

        <Field label="용기 (코드로 검색)">
          <input className={inputCls} placeholder="예: PLT-0032" value={unitQuery} onChange={(e) => setUnitQuery(e.target.value)} />
          <select className={`${inputCls} mt-1`} size={Math.min(6, Math.max(3, filteredUnits.length))}
            value={unitId} onChange={(e) => { setUnitId(Number(e.target.value)); setFromId(''); }}>
            {filteredUnits.map((u) => (
              <option key={u.id} value={u.id}>
                {u.code} · {u.container_type_name ?? ''} · {u.status === 'in_transit' ? '이동 중' : (u.current_location_code ?? '위치 없음')}
              </option>
            ))}
          </select>
        </Field>
        {unit && (
          <div className="text-xs text-gray-600 bg-gray-50 rounded p-2">
            현재 위치: <b>{unit.current_location_name ?? '-'}</b> ({unit.current_location_code ?? '-'}) · 적재: {contentsText(unit.contents)}
            {unit.status === 'in_transit' && <div className="text-amber-700 mt-1">이 용기는 이동 중입니다. 오른쪽 목록에서 먼저 도착 처리해 주십시오.</div>}
          </div>
        )}

        <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-end">
          <Field label="출발 위치 (비우면 현재 위치)">
            <select className={inputCls} value={fromId} onChange={(e) => setFromId(e.target.value ? Number(e.target.value) : '')}>
              <option value="">{unit?.current_location_code ? `현재 위치 (${unit.current_location_code})` : '선택'}</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.floor ? `[${l.floor}] ` : ''}{l.name} ({l.code})</option>)}
            </select>
          </Field>
          <ArrowRight className="mb-2 text-gray-400" size={18} />
          <Field label="도착 위치">
            <select className={inputCls} value={toId} onChange={(e) => setToId(e.target.value ? Number(e.target.value) : '')}>
              <option value="">선택</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.floor ? `[${l.floor}] ` : ''}{l.name} ({l.code})</option>)}
            </select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Field label="출발 시각">
            <input type="datetime-local" className={inputCls} value={departed} onChange={(e) => setDeparted(e.target.value)} />
          </Field>
          <Field label="도착 시각">
            <div className="flex items-center gap-2">
              <input type="checkbox" className="shrink-0" checked={withArrival} onChange={(e) => setWithArrival(e.target.checked)} />
              <input type="datetime-local" className={`${inputCls} min-w-0`} disabled={!withArrival} value={arrived} onChange={(e) => setArrived(e.target.value)} />
            </div>
          </Field>
        </div>
        <p className="text-[11px] text-gray-400 -mt-1">도착 시각을 체크하지 않으면 '이동 중'으로 기록되고, 도착했을 때 오른쪽 목록에서 처리합니다.</p>

        <div className="grid grid-cols-2 gap-2">
          <Field label="운반 수단"><input className={inputCls} list="tracking-carriers" placeholder="지게차, 대차, 수작업…" value={carrier} onChange={(e) => setCarrier(e.target.value)} /></Field>
          <Field label="작업자"><input className={inputCls} value={worker} onChange={(e) => setWorker(e.target.value)} /></Field>
        </div>
        <datalist id="tracking-carriers">
          {['지게차', '대차', '수작업', 'Hand-Carry', 'AGV', '컨베이어'].map((c) => <option key={c} value={c} />)}
        </datalist>
        <Field label="메모"><input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} /></Field>

        <button className={`${btnPrimary} w-full py-2`} disabled={!canSubmit} onClick={() => { setMsg(null); create.mutate(); }}>
          {withArrival ? '이동 기록 (도착까지)' : '출발 기록'}
        </button>
      </div>

      <div className="xl:col-span-3 bg-white rounded shadow">
        <div className="p-4 border-b flex items-center justify-between">
          <h2 className="font-semibold">이동 중 ({inTransit.length})</h2>
          <span className="text-xs text-gray-400">30초마다 새로 고침</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className={thCls}>용기</th><th className={thCls}>구간</th><th className={thCls}>출발</th>
                <th className={thCls}>경과</th><th className={thCls}>운반·작업자</th><th className={thCls}></th>
              </tr>
            </thead>
            <tbody>
              {inTransit.map((m) => {
                const elapsed = (now - (parseServerTime(m.departed_at)?.getTime() ?? now)) / 1000;
                return (
                  <tr key={m.id} className="hover:bg-gray-50">
                    <td className={`${tdCls} font-medium`}>{m.handling_unit_code}</td>
                    <td className={tdCls}>{m.from_location_code ?? '-'} → {m.to_location_code}</td>
                    <td className={tdCls}>{formatTime(m.departed_at)}</td>
                    <td className={tdCls}>{formatDuration(elapsed)}</td>
                    <td className={`${tdCls} text-gray-500`}>{[m.carrier, m.worker].filter(Boolean).join(' · ') || '-'}</td>
                    <td className={`${tdCls} whitespace-nowrap text-right space-x-1`}>
                      <button className={btnOutline} disabled={arrive.isPending} onClick={() => arrive.mutate(m.id)}>
                        <CheckCircle2 size={14} className="inline mr-1" />도착
                      </button>
                      <button className={btnDanger} disabled={cancel.isPending}
                        onClick={() => { if (window.confirm(`${m.handling_unit_code} 이동을 취소할까요?`)) cancel.mutate(m.id); }}>
                        <XCircle size={14} className="inline" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!inTransit.length && (
                <tr><td colSpan={6} className="text-center text-sm text-gray-400 py-10">이동 중인 용기가 없습니다.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
