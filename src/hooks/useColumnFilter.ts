import { useState, useMemo } from 'react';

export function useColumnFilter<T extends Record<string, any>>(data: T[]) {
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [openInputs, setOpenInputs] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const activeEntries = Object.entries(filters).filter(([, v]) => v.trim() !== '');
    if (activeEntries.length === 0) return data;
    return data.filter(row =>
      activeEntries.every(([key, value]) => {
        const cellVal = String(row[key] ?? '').toLowerCase();
        return cellVal.includes(value.toLowerCase());
      })
    );
  }, [data, filters]);

  const onFilter = (field: string, value: string) =>
    setFilters(prev => ({ ...prev, [field]: value }));

  const onToggle = (field: string) => {
    setOpenInputs(prev => {
      const next = new Set(prev);
      if (next.has(field)) {
        next.delete(field);
        setFilters(prev2 => { const n = { ...prev2 }; delete n[field]; return n; });
      } else {
        next.add(field);
      }
      return next;
    });
  };

  const clearAll = () => { setFilters({}); setOpenInputs(new Set()); };

  const isOpen = (field: string) => openInputs.has(field);
  const isActive = (field: string) => !!filters[field]?.trim();
  const hasAnyFilter = Object.values(filters).some(v => v.trim() !== '');

  return { filtered, filters, onFilter, onToggle, clearAll, isOpen, isActive, hasAnyFilter };
}
