import React from 'react';
import { STATUS_LABEL } from '../../api/tracking';

export const inputCls = 'border border-gray-300 rounded px-2 py-1.5 text-sm bg-white w-full focus:outline-none focus:ring-2 focus:ring-blue-200';
export const btnCls = 'px-3 py-1.5 rounded text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed';
export const btnPrimary = `${btnCls} bg-blue-600 text-white hover:bg-blue-700`;
export const btnOutline = `${btnCls} border border-gray-300 bg-white hover:bg-gray-50 text-gray-700`;
export const btnDanger = `${btnCls} border border-red-200 bg-white hover:bg-red-50 text-red-600`;
export const thCls = 'text-left text-xs font-semibold text-gray-500 px-3 py-2 border-b bg-gray-50 whitespace-nowrap';
export const tdCls = 'px-3 py-2 text-sm border-b align-top';

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block min-w-0">
      <span className="block text-xs text-gray-500 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-gray-400 mt-0.5">{hint}</span>}
    </label>
  );
}

const STATUS_COLOR: Record<string, string> = {
  stored: 'bg-green-50 text-green-700 border-green-200',
  completed: 'bg-green-50 text-green-700 border-green-200',
  in_transit: 'bg-amber-50 text-amber-700 border-amber-200',
  cancelled: 'bg-gray-100 text-gray-500 border-gray-200',
  retired: 'bg-gray-100 text-gray-500 border-gray-200',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-block text-xs px-2 py-0.5 rounded border ${STATUS_COLOR[status] ?? 'bg-gray-50 text-gray-600 border-gray-200'}`}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function Notice({ kind, children }: { kind: 'ok' | 'error'; children: React.ReactNode }) {
  return (
    <div className={`text-sm rounded px-3 py-2 border ${kind === 'ok' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-700'}`}>
      {children}
    </div>
  );
}

export function contentsText(contents: { part_number?: string; qty?: number }[] | undefined): string {
  if (!contents?.length) return '-';
  return contents.map((c) => `${c.part_number ?? '?'}${c.qty != null ? ` × ${c.qty}` : ''}`).join(', ');
}
