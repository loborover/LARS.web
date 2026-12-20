// 기준정보: 용기 종류(추상 규칙), 위치(층 + x, y), 용기 등록
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import { ContainerType, errorMessage, HandlingUnit, TrackingLocation, trackingApi } from '../../api/tracking';
import { useAuthStore } from '../../stores/auth';
import { btnOutline, btnPrimary, contentsText, Field, inputCls, Notice, StatusBadge, tdCls, thCls } from './common';

const num = (v: string) => (v.trim() === '' ? null : Number(v));
const str = (v: string) => (v.trim() === '' ? null : v.trim());

function Section({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded shadow">
      <div className="p-4 border-b">
        <h2 className="font-semibold">{title}</h2>
        <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
      </div>
      <div className="p-4 space-y-3">{children}</div>
    </section>
  );
}

// ── 용기 종류 ─────────────────────────────────────────────

const emptyType = { code: '', name: '', category: '', capacity: '', capacity_unit: '', rules: '{}', description: '' };

function ContainerTypes({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const { data: types = [] } = useQuery({ queryKey: ['tracking', 'container-types', 'all'], queryFn: () => trackingApi.containerTypes(true) });
  const { data: known = {} } = useQuery({ queryKey: ['tracking', 'rules'], queryFn: trackingApi.rules });
  const [f, setF] = useState(emptyType);
  const [editId, setEditId] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      let rules: Record<string, unknown>;
      try { rules = JSON.parse(f.rules || '{}'); } catch { throw new Error('규칙(JSON) 형식이 올바르지 않습니다.'); }
      const body = { name: f.name.trim(), category: str(f.category), capacity: num(f.capacity), capacity_unit: str(f.capacity_unit), rules, description: str(f.description) };
      return editId ? trackingApi.updateContainerType(editId, body) : trackingApi.createContainerType({ ...body, code: f.code.trim() });
    },
    onSuccess: (t) => { setMsg({ kind: 'ok', text: `${t.code} 저장했습니다.` }); setF(emptyType); setEditId(null); qc.invalidateQueries({ queryKey: ['tracking'] }); },
    onError: (e) => setMsg({ kind: 'error', text: errorMessage(e) }),
  });
  const toggle = useMutation({
    mutationFn: (t: ContainerType) => trackingApi.updateContainerType(t.id, { is_active: !t.is_active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tracking'] }),
  });
  const edit = (t: ContainerType) => {
    setEditId(t.id);
    setF({ code: t.code, name: t.name, category: t.category ?? '', capacity: t.capacity?.toString() ?? '', capacity_unit: t.capacity_unit ?? '', rules: JSON.stringify(t.rules ?? {}, null, 2), description: t.description ?? '' });
  };

  return (
    <Section title="용기 종류" desc="대차, 박스, Hand-Carry, Pallet 등 사용처의 규격 용기를 자유롭게 정의합니다. 분류와 규칙은 현장마다 다르게 적을 수 있습니다.">
      {canEdit && (
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2 items-start">
          <Field label="코드"><input className={inputCls} disabled={!!editId} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="PLT-1100" /></Field>
          <Field label="이름"><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="표준 팔레트" /></Field>
          <Field label="분류"><input className={inputCls} list="tracking-categories" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} /></Field>
          <Field label="용량"><input className={inputCls} type="number" value={f.capacity} onChange={(e) => setF({ ...f, capacity: e.target.value })} /></Field>
          <Field label="용량 단위"><input className={inputCls} value={f.capacity_unit} onChange={(e) => setF({ ...f, capacity_unit: e.target.value })} placeholder="EA, BOX, kg" /></Field>
          <Field label="설명"><input className={inputCls} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          <div className="col-span-2 md:col-span-4">
            <Field label="규칙 (JSON, 자유 형식)">
              <textarea className={`${inputCls} font-mono text-xs h-24`} value={f.rules} onChange={(e) => setF({ ...f, rules: e.target.value })} />
            </Field>
          </div>
          <div className="col-span-2 text-[11px] text-gray-500 space-y-0.5 pt-5">
            <div className="font-semibold text-gray-600">시스템이 해석하는 규칙</div>
            {Object.entries(known).map(([k, v]) => <div key={k}><code className="text-gray-700">{k}</code>: {v}</div>)}
            <div>그 밖의 키는 저장·표시만 합니다. 예: {'{"max_dwell_minutes": 120, "세척주기": "주 1회"}'}</div>
          </div>
          <div className="col-span-2 md:col-span-6 flex gap-2">
            <button className={btnPrimary} disabled={!f.code.trim() || !f.name.trim() || save.isPending} onClick={() => { setMsg(null); save.mutate(); }}>{editId ? '수정 저장' : '추가'}</button>
            {editId && <button className={btnOutline} onClick={() => { setEditId(null); setF(emptyType); }}>취소</button>}
          </div>
        </div>
      )}
      <datalist id="tracking-categories">{['대차', '박스', 'Hand-Carry', 'Pallet'].map((c) => <option key={c} value={c} />)}</datalist>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <div className="overflow-x-auto border rounded">
        <table className="w-full">
          <thead><tr><th className={thCls}>코드</th><th className={thCls}>이름</th><th className={thCls}>분류</th><th className={thCls}>용량</th><th className={thCls}>규칙</th><th className={thCls}>사용</th><th className={thCls}></th></tr></thead>
          <tbody>
            {types.map((t) => (
              <tr key={t.id} className={t.is_active ? '' : 'text-gray-400'}>
                <td className={`${tdCls} font-medium`}>{t.code}</td><td className={tdCls}>{t.name}</td><td className={tdCls}>{t.category ?? '-'}</td>
                <td className={tdCls}>{t.capacity != null ? `${t.capacity} ${t.capacity_unit ?? ''}` : '-'}</td>
                <td className={`${tdCls} font-mono text-xs text-gray-500 max-w-[280px] truncate`} title={JSON.stringify(t.rules)}>{Object.keys(t.rules ?? {}).length ? JSON.stringify(t.rules) : '-'}</td>
                <td className={tdCls}>{canEdit ? <input type="checkbox" checked={t.is_active} onChange={() => toggle.mutate(t)} /> : (t.is_active ? '예' : '아니요')}</td>
                <td className={tdCls}>{canEdit && <button className="text-gray-400 hover:text-gray-700" onClick={() => edit(t)}><Pencil size={14} /></button>}</td>
              </tr>
            ))}
            {!types.length && <tr><td colSpan={7} className="text-center text-sm text-gray-400 py-6">등록된 용기 종류가 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

// ── 위치 ─────────────────────────────────────────────────

const emptyLoc = { code: '', name: '', floor: '', zone: '', x_coord: '', y_coord: '', layout_ref: '' };

function Locations({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const { data: locs = [] } = useQuery({ queryKey: ['tracking', 'locations', 'all'], queryFn: () => trackingApi.locations(true) });
  const [f, setF] = useState(emptyLoc);
  const [editId, setEditId] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const save = useMutation({
    mutationFn: () => {
      const body = { name: f.name.trim(), floor: str(f.floor), zone: str(f.zone), x_coord: num(f.x_coord), y_coord: num(f.y_coord), layout_ref: str(f.layout_ref) };
      return editId ? trackingApi.updateLocation(editId, body) : trackingApi.createLocation({ ...body, code: f.code.trim() });
    },
    onSuccess: (l) => { setMsg({ kind: 'ok', text: `${l.code} 저장했습니다.` }); setF(emptyLoc); setEditId(null); qc.invalidateQueries({ queryKey: ['tracking'] }); },
    onError: (e) => setMsg({ kind: 'error', text: errorMessage(e) }),
  });
  const toggle = useMutation({
    mutationFn: (l: TrackingLocation) => trackingApi.updateLocation(l.id, { is_active: !l.is_active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tracking'] }),
  });
  const edit = (l: TrackingLocation) => {
    setEditId(l.id);
    setF({ code: l.code, name: l.name, floor: l.floor ?? '', zone: l.zone ?? '', x_coord: l.x_coord?.toString() ?? '', y_coord: l.y_coord?.toString() ?? '', layout_ref: l.layout_ref ?? '' });
  };
  return (
    <Section title="위치" desc="층과 평면 좌표(x, y, mm)로 위치를 정합니다. 코드는 Layout Liner 도면의 설비 번호·도형 이름과 같게 맞추면 도면과 연결됩니다.">
      {canEdit && (
        <div className="grid grid-cols-2 md:grid-cols-7 gap-2 items-end">
          <Field label="코드"><input className={inputCls} disabled={!!editId} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="IN-01" /></Field>
          <Field label="이름"><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="입고장" /></Field>
          <Field label="층"><input className={inputCls} value={f.floor} onChange={(e) => setF({ ...f, floor: e.target.value })} placeholder="1F" /></Field>
          <Field label="구역"><input className={inputCls} value={f.zone} onChange={(e) => setF({ ...f, zone: e.target.value })} /></Field>
          <Field label="X (mm)"><input className={inputCls} type="number" value={f.x_coord} onChange={(e) => setF({ ...f, x_coord: e.target.value })} /></Field>
          <Field label="Y (mm)"><input className={inputCls} type="number" value={f.y_coord} onChange={(e) => setF({ ...f, y_coord: e.target.value })} /></Field>
          <Field label="도면 객체 id"><input className={inputCls} value={f.layout_ref} onChange={(e) => setF({ ...f, layout_ref: e.target.value })} placeholder="선택" /></Field>
          <div className="col-span-2 md:col-span-7 flex gap-2">
            <button className={btnPrimary} disabled={!f.code.trim() || !f.name.trim() || save.isPending} onClick={() => { setMsg(null); save.mutate(); }}>{editId ? '수정 저장' : '추가'}</button>
            {editId && <button className={btnOutline} onClick={() => { setEditId(null); setF(emptyLoc); }}>취소</button>}
          </div>
        </div>
      )}
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <div className="overflow-x-auto border rounded max-h-[360px] overflow-y-auto">
        <table className="w-full">
          <thead className="sticky top-0"><tr><th className={thCls}>층</th><th className={thCls}>코드</th><th className={thCls}>이름</th><th className={thCls}>구역</th><th className={thCls}>X, Y (mm)</th><th className={thCls}>사용</th><th className={thCls}></th></tr></thead>
          <tbody>
            {locs.map((l) => (
              <tr key={l.id} className={l.is_active ? '' : 'text-gray-400'}>
                <td className={tdCls}>{l.floor ?? '-'}</td><td className={`${tdCls} font-medium`}>{l.code}</td><td className={tdCls}>{l.name}</td><td className={tdCls}>{l.zone ?? '-'}</td>
                <td className={tdCls}>{l.x_coord != null && l.y_coord != null ? `${l.x_coord}, ${l.y_coord}` : '-'}</td>
                <td className={tdCls}>{canEdit ? <input type="checkbox" checked={l.is_active} onChange={() => toggle.mutate(l)} /> : (l.is_active ? '예' : '아니요')}</td>
                <td className={tdCls}>{canEdit && <button className="text-gray-400 hover:text-gray-700" onClick={() => edit(l)}><Pencil size={14} /></button>}</td>
              </tr>
            ))}
            {!locs.length && <tr><td colSpan={7} className="text-center text-sm text-gray-400 py-6">등록된 위치가 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

// ── 용기 ─────────────────────────────────────────────────

const emptyUnit = { code: '', container_type_id: '' as number | '', current_location_id: '' as number | '', contents: '', note: '' };

function parseContents(text: string) {
  // "P-1001:10, P-1002:5" → [{part_number, qty}]
  return text.split(',').map((s) => s.trim()).filter(Boolean).map((s) => {
    const [pn, qty] = s.split(':').map((x) => x.trim());
    return qty !== undefined && qty !== '' && !Number.isNaN(Number(qty)) ? { part_number: pn, qty: Number(qty) } : { part_number: pn };
  });
}
const contentsInput = (u: HandlingUnit) => (u.contents ?? []).map((c) => (c.qty != null ? `${c.part_number}:${c.qty}` : `${c.part_number}`)).join(', ');

function Units({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const { data: units = [] } = useQuery({ queryKey: ['tracking', 'units', 'all'], queryFn: () => trackingApi.units({ include_inactive: true }) });
  const { data: types = [] } = useQuery({ queryKey: ['tracking', 'container-types'], queryFn: () => trackingApi.containerTypes() });
  const { data: locs = [] } = useQuery({ queryKey: ['tracking', 'locations'], queryFn: () => trackingApi.locations() });
  const [f, setF] = useState(emptyUnit);
  const [editId, setEditId] = useState<number | null>(null);
  const [bulk, setBulk] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const editing = units.find((u) => u.id === editId);

  const save = useMutation({
    mutationFn: async () => {
      const base = { container_type_id: f.container_type_id as number, contents: parseContents(f.contents), note: str(f.note) };
      if (editId) {
        const body: Partial<HandlingUnit> = { ...base };
        if (editing?.status !== 'in_transit' && (f.current_location_id || null) !== editing?.current_location_id) {
          body.current_location_id = (f.current_location_id || null) as number | null;
        }
        return [await trackingApi.updateUnit(editId, body)];
      }
      // 여러 코드를 한 번에: 쉼표·줄바꿈으로 구분
      const codes = (bulk.trim() ? bulk : f.code).split(/[\s,]+/).map((c) => c.trim()).filter(Boolean);
      const out: HandlingUnit[] = [];
      for (const code of codes) out.push(await trackingApi.createUnit({ ...base, code, current_location_id: (f.current_location_id || null) as number | null }));
      return out;
    },
    onSuccess: (list) => { setMsg({ kind: 'ok', text: `${list.map((u) => u.code).join(', ')} 저장했습니다.` }); setF(emptyUnit); setBulk(''); setEditId(null); qc.invalidateQueries({ queryKey: ['tracking'] }); },
    onError: (e) => { setMsg({ kind: 'error', text: errorMessage(e) }); qc.invalidateQueries({ queryKey: ['tracking'] }); },
  });
  const toggle = useMutation({
    mutationFn: (u: HandlingUnit) => trackingApi.updateUnit(u.id, { is_active: !u.is_active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tracking'] }),
    onError: (e) => setMsg({ kind: 'error', text: errorMessage(e) }),
  });
  const edit = (u: HandlingUnit) => {
    setEditId(u.id);
    setF({ code: u.code, container_type_id: u.container_type_id, current_location_id: u.current_location_id ?? '', contents: contentsInput(u), note: u.note ?? '' });
  };

  return (
    <Section title="용기" desc="실제로 움직이는 용기 한 개 한 개입니다(예: PLT-0032). 여러 개를 한꺼번에 등록하려면 '여러 코드'에 쉼표나 줄바꿈으로 적으십시오.">
      {canEdit && (
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2 items-start">
          <Field label="코드"><input className={inputCls} disabled={!!editId || !!bulk.trim()} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="PLT-0001" /></Field>
          <Field label="용기 종류"><select className={inputCls} value={f.container_type_id} onChange={(e) => setF({ ...f, container_type_id: e.target.value ? Number(e.target.value) : '' })}>
            <option value="">선택</option>{types.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.code})</option>)}</select></Field>
          <Field label={editing?.status === 'in_transit' ? '현재 위치 (이동 중이라 변경 불가)' : '현재 위치'}>
            <select className={inputCls} disabled={editing?.status === 'in_transit'} value={f.current_location_id} onChange={(e) => setF({ ...f, current_location_id: e.target.value ? Number(e.target.value) : '' })}>
              <option value="">없음</option>{locs.map((l) => <option key={l.id} value={l.id}>{l.name} ({l.code})</option>)}</select></Field>
          <Field label="적재 내용" hint="품번:수량, 품번:수량"><input className={inputCls} value={f.contents} onChange={(e) => setF({ ...f, contents: e.target.value })} placeholder="P-1001:10, P-1002:5" /></Field>
          <Field label="메모"><input className={inputCls} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
          {!editId && <Field label="여러 코드 (선택)"><textarea className={`${inputCls} h-[34px]`} value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder="PLT-0002, PLT-0003" /></Field>}
          <div className="col-span-2 md:col-span-6 flex gap-2">
            <button className={btnPrimary} disabled={(!f.code.trim() && !bulk.trim() && !editId) || !f.container_type_id || save.isPending} onClick={() => { setMsg(null); save.mutate(); }}>{editId ? '수정 저장' : '추가'}</button>
            {editId && <button className={btnOutline} onClick={() => { setEditId(null); setF(emptyUnit); }}>취소</button>}
          </div>
        </div>
      )}
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <div className="overflow-x-auto border rounded max-h-[420px] overflow-y-auto">
        <table className="w-full">
          <thead className="sticky top-0"><tr><th className={thCls}>코드</th><th className={thCls}>종류</th><th className={thCls}>상태</th><th className={thCls}>현재 위치</th><th className={thCls}>적재</th><th className={thCls}>사용</th><th className={thCls}></th></tr></thead>
          <tbody>
            {units.map((u) => (
              <tr key={u.id} className={u.is_active ? '' : 'text-gray-400'}>
                <td className={`${tdCls} font-medium`}>{u.code}</td><td className={tdCls}>{u.container_type_name} <span className="text-gray-400">{u.category ?? ''}</span></td>
                <td className={tdCls}><StatusBadge status={u.status} /></td><td className={tdCls}>{u.current_location_name ?? '-'}</td>
                <td className={`${tdCls} text-gray-500`}>{contentsText(u.contents)}</td>
                <td className={tdCls}>{canEdit ? <input type="checkbox" checked={u.is_active} onChange={() => toggle.mutate(u)} /> : (u.is_active ? '예' : '아니요')}</td>
                <td className={tdCls}>{canEdit && <button className="text-gray-400 hover:text-gray-700" onClick={() => edit(u)}><Pencil size={14} /></button>}</td>
              </tr>
            ))}
            {!units.length && <tr><td colSpan={7} className="text-center text-sm text-gray-400 py-6">등록된 용기가 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

export default function MasterDataTab() {
  const role = useAuthStore((s) => s.user?.role ?? 'viewer');
  const isManager = role === 'manager' || role === 'admin';
  const canWrite = isManager || role === 'internal';
  return (
    <div className="space-y-4">
      {!isManager && <p className="text-xs text-gray-500">용기 종류와 위치는 manager·admin만 바꿀 수 있습니다.</p>}
      <ContainerTypes canEdit={isManager} />
      <Locations canEdit={isManager} />
      <Units canEdit={canWrite} />
    </div>
  );
}
