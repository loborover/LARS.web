import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import React from 'react';

interface DayCell {
  required: number;
  incoming: number;
  defect: number;
  balance: number;
}

interface MatrixRow {
  item_id: number;
  part_number: string;
  description: string | null;
  level: string | null;
  supply_type: string | null;
  uom: string;
  vendor_primary: string | null;
  vendor_secondary: string | null;
  plan_qty: number;
  inventory_qty: number;
  by_date: Record<string, DayCell>;
}

interface MatrixData {
  date_columns: string[];
  rows: MatrixRow[];
}

interface Props {
  data: MatrixData;
  onDataChange: () => void;
}

// 재고잔량 색상
function balanceColor(bal: number): string {
  if (bal < 0) return 'bg-red-100 text-red-700 font-black';
  if (bal === 0) return 'bg-yellow-50 text-yellow-700 font-bold';
  return 'text-green-700';
}

// 날짜 표시 축약
function shortDate(d: string) {
  return d.slice(5); // "MM-DD"
}

export function PSIMatrixV2({ data, onDataChange }: Props) {
  const { date_columns, rows } = data;

  // ── 인라인 편집 상태 ─────────────────────────────────────────────
  const [editingCell, setEditingCell] = useState<{
    item_id: number;
    part_number: string;
    date: string;
    field: 'incoming' | 'defect';
    value: string;
  } | null>(null);

  const [editingInventory, setEditingInventory] = useState<{
    item_id: number;
    value: string;
  } | null>(null);

  // ── Mutations ────────────────────────────────────────────────────
  const upsertMutation = useMutation({
    mutationFn: async (body: {
      part_number: string; record_date: string;
      incoming_qty: number; defect_qty: number;
    }) => apiClient.put('/psi/daily-records/upsert', {
      part_number: body.part_number,
      record_date: body.record_date,
      incoming_qty: body.incoming_qty,
      defect_qty: body.defect_qty,
    }),
    onSuccess: () => { setEditingCell(null); onDataChange(); },
  });

  const inventoryMutation = useMutation({
    mutationFn: async ({ item_id, inventory_qty }: { item_id: number; inventory_qty: number }) =>
      apiClient.patch(`/psi/items/${item_id}/inventory`, { inventory_qty }),
    onSuccess: () => { setEditingInventory(null); onDataChange(); },
  });

  // ── 셀 편집 핸들러 ───────────────────────────────────────────────
  const handleCellClick = (
    row: MatrixRow, date: string,
    field: 'incoming' | 'defect'
  ) => {
    const cell = row.by_date[date];
    setEditingCell({
      item_id: row.item_id,
      part_number: row.part_number,
      date,
      field,
      value: String(field === 'incoming' ? cell.incoming : cell.defect),
    });
  };

  const handleCellSave = (row: MatrixRow, date: string) => {
    if (!editingCell) return;
    const cell = row.by_date[date];
    const newVal = parseFloat(editingCell.value) || 0;
    upsertMutation.mutate({
      part_number: row.part_number,
      record_date: date,
      incoming_qty: editingCell.field === 'incoming' ? newVal : cell.incoming,
      defect_qty: editingCell.field === 'defect' ? newVal : cell.defect,
    });
  };

  const FIXED_COLS_WIDTH = 512; // px: 협력사(96)+2차협력사(80)+품번(128)+품명(144)+재고(64)

  return (
    <div className="bg-white rounded-xl border shadow-sm overflow-hidden h-full flex flex-col">
      <div className="overflow-auto flex-1">
        <table className="text-[11px] border-collapse" style={{ minWidth: `${FIXED_COLS_WIDTH + date_columns.length * 72}px` }}>

          {/* ── 헤더 ────────────────────────────────────────────── */}
          <thead className="sticky top-0 z-20">
            {/* 행 레이블 행 */}
            <tr className="bg-gray-800 text-white">
              <th colSpan={5} className="sticky left-0 z-30 bg-gray-800 px-2 py-1.5 text-left text-[10px] font-black uppercase tracking-wider border-r border-gray-600">
                품목 정보
              </th>
              {date_columns.map(d => (
                <th key={d} className="px-1 py-1.5 text-center text-[10px] font-bold whitespace-nowrap border-l border-gray-700 w-16">
                  {shortDate(d)}
                </th>
              ))}
            </tr>
            {/* 고정 컬럼 레이블 */}
            <tr className="bg-gray-100">
              {([
                ['협력사',    'w-24',  0  ],
                ['2차협력사', 'w-20',  96 ],
                ['품번',      'w-32',  176],
                ['품명',      'w-36',  304],
                ['재고',      'w-16',  448],
              ] as [string, string, number][]).map(([label, w, leftPx]) => (
                <th key={label}
                  className={`sticky bg-gray-100 px-2 py-1 text-[10px] font-black text-gray-500 uppercase border-b border-r ${w}`}
                  style={{ left: leftPx, zIndex: 10 }}
                >
                  {label}
                </th>
              ))}
              {date_columns.map(d => (
                <th key={d} className="px-1 py-1 text-[9px] text-gray-400 text-center border-b border-l">
                  D+{date_columns.indexOf(d)}
                </th>
              ))}
            </tr>
            {/* 행 타입 안내 */}
            <tr className="bg-white border-b-2 border-gray-300">
              <td colSpan={5} className="sticky left-0 z-10 bg-white px-2 py-0.5 text-[9px] text-gray-400">
                <span className="mr-3 text-gray-400 font-bold">① 소요량</span>
                <span className="mr-3 text-blue-500 font-bold">② 입고</span>
                <span className="mr-3 text-orange-500 font-bold">③ 불량</span>
                <span className="text-green-600 font-bold">④ 잔량</span>
              </td>
              {date_columns.map(d => <td key={d} className="border-l bg-white" />)}
            </tr>
          </thead>

          {/* ── 바디 ─────────────────────────────────────────────── */}
          <tbody>
            {rows.map((row, ri) => {
              const isEdInventory = editingInventory?.item_id === row.item_id;
              const evenBg = ri % 2 === 0 ? 'bg-white' : 'bg-gray-50/60';

              return [
                // 1행: 소요량
                <tr key={`${row.part_number}-req`} className={`${evenBg} group`}>
                  {/* ── 고정 컬럼 (4행 병합): 협력사→2차→품번→품명→재고 ── */}
                  <td className={`sticky ${evenBg} px-1 py-0 border-r border-b text-gray-500 truncate max-w-[96px]`}
                      style={{ left: 0, zIndex: 5 }} rowSpan={4} title={row.vendor_primary ?? ''}>
                    {row.vendor_primary}
                  </td>
                  <td className={`sticky ${evenBg} px-1 py-0 border-r border-b text-gray-400 text-[10px] truncate max-w-[80px]`}
                      style={{ left: 96, zIndex: 5 }} rowSpan={4} title={row.vendor_secondary ?? ''}>
                    {row.vendor_secondary}
                  </td>
                  <td className={`sticky ${evenBg} px-2 py-0 border-r border-b font-mono font-bold text-blue-700 whitespace-nowrap`}
                      style={{ left: 176, zIndex: 5 }} rowSpan={4}>
                    {row.part_number}
                  </td>
                  <td className={`sticky ${evenBg} px-2 py-0 border-r border-b text-gray-600 truncate max-w-[144px]`}
                      style={{ left: 304, zIndex: 5 }} rowSpan={4} title={row.description ?? ''}>
                    {row.description}
                  </td>
                  <td className={`sticky ${evenBg} px-1 py-0 border-r border-b text-right font-black text-gray-700 cursor-pointer hover:bg-blue-50`}
                      style={{ left: 448, zIndex: 5 }} rowSpan={4}
                      onClick={() => setEditingInventory({ item_id: row.item_id, value: String(row.inventory_qty) })}>
                    {isEdInventory ? (
                      <input
                        autoFocus type="number"
                        value={editingInventory!.value}
                        onChange={e => setEditingInventory({ ...editingInventory!, value: e.target.value })}
                        onBlur={() => inventoryMutation.mutate({ item_id: row.item_id, inventory_qty: parseFloat(editingInventory!.value) || 0 })}
                        onKeyDown={e => { if (e.key === 'Enter') inventoryMutation.mutate({ item_id: row.item_id, inventory_qty: parseFloat(editingInventory!.value) || 0 }); if (e.key === 'Escape') setEditingInventory(null); }}
                        className="w-14 text-right text-xs border-b border-blue-500 bg-blue-50 outline-none"
                        onClick={e => e.stopPropagation()}
                      />
                    ) : (
                      <span className="text-blue-600">{row.inventory_qty.toLocaleString()}</span>
                    )}
                  </td>

                  {/* 날짜 데이터: 소요량 */}
                  {date_columns.map(d => {
                    const cell = row.by_date[d] ?? { required: 0, incoming: 0, defect: 0, balance: 0 };
                    return (
                      <td key={d} className="px-1 py-0.5 text-right border-l border-b text-gray-400 font-medium">
                        {cell.required > 0 ? cell.required.toLocaleString(undefined, { maximumFractionDigits: 0 }) : ''}
                      </td>
                    );
                  })}
                </tr>,
                // 2행: 입고수량
                <tr key={`${row.part_number}-in`} className={evenBg}>
                  {date_columns.map(d => {
                    const cell = row.by_date[d] ?? { required: 0, incoming: 0, defect: 0, balance: 0 };
                    const isEditing = editingCell?.part_number === row.part_number && editingCell.date === d && editingCell.field === 'incoming';
                    return (
                      <td key={d}
                        className="px-1 py-0.5 text-right border-l border-b text-blue-500 cursor-pointer hover:bg-blue-50/50"
                        onClick={() => handleCellClick(row, d, 'incoming')}
                      >
                        {isEditing ? (
                          <input autoFocus type="number"
                            value={editingCell!.value}
                            onChange={e => setEditingCell({ ...editingCell!, value: e.target.value })}
                            onBlur={() => handleCellSave(row, d)}
                            onKeyDown={e => { if (e.key === 'Enter') handleCellSave(row, d); if (e.key === 'Escape') setEditingCell(null); }}
                            className="w-12 text-right text-[11px] border-b border-blue-500 bg-blue-50 outline-none"
                            onClick={e => e.stopPropagation()}
                          />
                        ) : cell.incoming > 0 ? (
                          <span className="font-bold text-blue-600">{cell.incoming.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                        ) : <span className="text-gray-100 text-[9px]">+</span>}
                      </td>
                    );
                  })}
                </tr>,
                // 3행: 불량수량
                <tr key={`${row.part_number}-def`} className={evenBg}>
                  {date_columns.map(d => {
                    const cell = row.by_date[d] ?? { required: 0, incoming: 0, defect: 0, balance: 0 };
                    const isEditing = editingCell?.part_number === row.part_number && editingCell.date === d && editingCell.field === 'defect';
                    return (
                      <td key={d}
                        className="px-1 py-0.5 text-right border-l border-b text-orange-400 cursor-pointer hover:bg-orange-50/50"
                        onClick={() => handleCellClick(row, d, 'defect')}
                      >
                        {isEditing ? (
                          <input autoFocus type="number"
                            value={editingCell!.value}
                            onChange={e => setEditingCell({ ...editingCell!, value: e.target.value })}
                            onBlur={() => handleCellSave(row, d)}
                            onKeyDown={e => { if (e.key === 'Enter') handleCellSave(row, d); if (e.key === 'Escape') setEditingCell(null); }}
                            className="w-12 text-right text-[11px] border-b border-orange-400 bg-orange-50 outline-none"
                            onClick={e => e.stopPropagation()}
                          />
                        ) : cell.defect > 0 ? (
                          <span className="font-bold text-orange-500">{cell.defect.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                        ) : <span className="text-gray-100 text-[9px]">-</span>}
                      </td>
                    );
                  })}
                </tr>,
                // 4행: 재고잔량
                <tr key={`${row.part_number}-bal`} className={`${evenBg} border-b-2 border-gray-200`}>
                  {date_columns.map(d => {
                    const cell = row.by_date[d] ?? { required: 0, incoming: 0, defect: 0, balance: 0 };
                    return (
                      <td key={d} className={`px-1 py-0.5 text-right border-l text-[11px] ${balanceColor(cell.balance)}`}>
                        {cell.balance !== 0 ? cell.balance.toLocaleString(undefined, { maximumFractionDigits: 0 }) : ''}
                      </td>
                    );
                  })}
                </tr>
              ];
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
