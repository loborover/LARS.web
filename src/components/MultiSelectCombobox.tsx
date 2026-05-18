import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ChevronDown } from 'lucide-react';

interface MultiSelectComboboxProps {
  label: string;
  options: string[];
  selected: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  maxDisplayed?: number;
}

export function MultiSelectCombobox({
  label, options, selected, onChange,
  placeholder = '전체', maxDisplayed = 2,
}: MultiSelectComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const filtered = useMemo(
    () => options.filter(o => o.toLowerCase().includes(search.toLowerCase())),
    [options, search]
  );

  const toggle = (val: string) =>
    onChange(selected.includes(val) ? selected.filter(v => v !== val) : [...selected, val]);

  const clearAll = (e: React.MouseEvent) => { e.stopPropagation(); onChange([]); };

  const displayText = selected.length === 0
    ? placeholder
    : selected.length <= maxDisplayed
      ? selected.join(', ')
      : `${selected.slice(0, maxDisplayed).join(', ')} +${selected.length - maxDisplayed}`;

  return (
    <div className="space-y-1 relative" ref={ref}>
      <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block">{label}</label>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={`flex items-center gap-1.5 h-8 min-w-[120px] max-w-[200px] rounded-md border px-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${
          selected.length > 0 ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-600'
        }`}
      >
        <span className="flex-1 text-left truncate">{displayText}</span>
        {selected.length > 0 && (
          <span className="flex-shrink-0 w-4 h-4 rounded-full bg-blue-500 text-white text-[9px] flex items-center justify-center font-black cursor-pointer hover:bg-blue-700"
            onClick={clearAll} title="선택 해제">×</span>
        )}
        <ChevronDown size={12} className={`flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 z-50 bg-white border border-gray-200 rounded-lg shadow-lg w-56">
          <div className="p-2 border-b">
            <input
              type="text" value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}
              placeholder="검색..." autoFocus
              className="w-full h-7 rounded border px-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-400"
            />
          </div>
          {selected.length > 0 && (
            <div className="px-3 py-1.5 border-b">
              <button type="button" onClick={() => onChange([])}
                className="text-[10px] text-red-500 hover:text-red-700 font-bold">
                전체 해제 ({selected.length}개 선택됨)
              </button>
            </div>
          )}
          <ul className="max-h-48 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-xs text-gray-400">검색 결과 없음</li>
            ) : filtered.map(opt => (
              <li key={opt}>
                <label className="flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50 cursor-pointer text-xs">
                  <input type="checkbox" checked={selected.includes(opt)} onChange={() => toggle(opt)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                  <span className="truncate" title={opt}>{opt}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
