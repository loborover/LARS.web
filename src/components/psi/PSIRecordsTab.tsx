import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { Plus, Trash2, X, Save } from 'lucide-react';
import { Button } from '../ui/button';
import React from 'react';

interface DailyRecord {
  id: number;
  part_number: string;
  record_date: string;
  incoming_qty: number;
  defect_qty: number;
  note: string | null;
  recorded_by_name: string | null;
}

export function PSIRecordsTab() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    part_number: '', record_date: new Date().toISOString().split('T')[0],
    incoming_qty: '', defect_qty: '', note: '',
  });
  const [filterPn, setFilterPn] = useState('');

  const { data: records = [], isLoading } = useQuery({
    queryKey: ['psi-daily-records', filterPn],
    queryFn: async () => {
      const params: any = {};
      if (filterPn) params.part_number = filterPn;
      const res = await apiClient.get('/psi/daily-records', { params });
      return res.data as DailyRecord[];
    },
  });

  const upsertMutation = useMutation({
    mutationFn: async () => apiClient.put('/psi/daily-records/upsert', {
      part_number: form.part_number,
      record_date: form.record_date,
      incoming_qty: parseFloat(form.incoming_qty) || 0,
      defect_qty: parseFloat(form.defect_qty) || 0,
      note: form.note || null,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['psi-daily-records'] });
      qc.invalidateQueries({ queryKey: ['psi-matrix-v2'] });
      setShowForm(false);
      setForm({ part_number: '', record_date: new Date().toISOString().split('T')[0], incoming_qty: '', defect_qty: '', note: '' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiClient.delete(`/psi/daily-records/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['psi-daily-records'] });
      qc.invalidateQueries({ queryKey: ['psi-matrix-v2'] });
    },
  });

  return (
    <div className="bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col h-full">
      {/* 툴바 */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50">
        <div className="flex items-center gap-3">
          <input
            type="text" value={filterPn}
            onChange={e => setFilterPn(e.target.value)}
            placeholder="품번 검색..."
            className="h-8 px-3 rounded-md border text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 w-48"
          />
          <span className="text-xs text-gray-400">{records.length}건</span>
        </div>
        <Button size="sm" onClick={() => setShowForm(true)} className="flex gap-1.5 items-center h-8 font-bold">
          <Plus size={14} /> 입고/불량 등록
        </Button>
      </div>

      {/* 등록 폼 */}
      {showForm && (
        <div className="px-4 py-3 border-b bg-blue-50/40 flex items-end gap-3 flex-wrap animate-in slide-in-from-top-1 duration-200">
          {[
            { label: '품번', field: 'part_number', type: 'text', placeholder: '품번 입력' },
            { label: '날짜', field: 'record_date', type: 'date', placeholder: '' },
            { label: '입고수량', field: 'incoming_qty', type: 'number', placeholder: '0' },
            { label: '불량수량', field: 'defect_qty', type: 'number', placeholder: '0' },
            { label: '비고', field: 'note', type: 'text', placeholder: '메모' },
          ].map(f => (
            <div key={f.field} className="space-y-1">
              <label className="text-[10px] font-black text-gray-500 uppercase ml-1">{f.label}</label>
              <input
                type={f.type}
                value={(form as any)[f.field]}
                onChange={e => setForm({ ...form, [f.field]: e.target.value })}
                placeholder={f.placeholder}
                className="h-8 px-2 rounded-md border text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white w-36 shadow-sm"
              />
            </div>
          ))}
          <div className="flex gap-2">
            <Button size="sm" className="h-8" onClick={() => upsertMutation.mutate()} disabled={!form.part_number || upsertMutation.isPending}>
              <Save size={13} />
            </Button>
            <Button size="sm" variant="ghost" className="h-8" onClick={() => setShowForm(false)}>
              <X size={13} />
            </Button>
          </div>
        </div>
      )}

      {/* 목록 */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-xs border-collapse">
          <thead className="sticky top-0 bg-gray-50 shadow-sm z-10">
            <tr>
              {['날짜', '품번', '입고수량', '불량수량', '비고', '기록자', ''].map(h => (
                <th key={h} className="px-3 py-2 text-left text-[10px] font-black text-gray-400 uppercase border-b whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {isLoading ? (
              <tr><td colSpan={7} className="py-12 text-center text-gray-300">로딩 중...</td></tr>
            ) : records.length === 0 ? (
              <tr><td colSpan={7} className="py-12 text-center text-gray-300">기록이 없습니다.</td></tr>
            ) : records.map(r => (
              <tr key={r.id} className="hover:bg-gray-50/50 transition-colors">
                <td className="px-3 py-1.5 font-mono text-gray-500">{r.record_date}</td>
                <td className="px-3 py-1.5 font-mono font-bold text-blue-700">{r.part_number}</td>
                <td className="px-3 py-1.5 text-right font-bold text-blue-600">
                  {r.incoming_qty > 0 ? r.incoming_qty.toLocaleString() : '-'}
                </td>
                <td className="px-3 py-1.5 text-right font-bold text-orange-500">
                  {r.defect_qty > 0 ? r.defect_qty.toLocaleString() : '-'}
                </td>
                <td className="px-3 py-1.5 text-gray-500 truncate max-w-xs">{r.note || '-'}</td>
                <td className="px-3 py-1.5 text-gray-400">{r.recorded_by_name || '-'}</td>
                <td className="px-3 py-1.5 text-right">
                  <button
                    onClick={() => { if (window.confirm('삭제하시겠습니까?')) deleteMutation.mutate(r.id); }}
                    className="p-1 text-gray-300 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
