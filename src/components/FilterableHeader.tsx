import { Filter } from 'lucide-react';

interface Props {
  label: string;
  field: string;
  filters: Record<string, string>;
  isOpen: (field: string) => boolean;
  isActive: (field: string) => boolean;
  onToggle: (field: string) => void;
  onFilter: (field: string, value: string) => void;
  align?: 'left' | 'right' | 'center';
  className?: string;
}

export function FilterableHeader({
  label, field, filters, isOpen, isActive, onToggle, onFilter, align = 'left', className = ''
}: Props) {
  return (
    <th className={`px-3 py-2 font-semibold text-gray-600 text-[11px] bg-gray-50 border-b uppercase tracking-wider ${className}`}>
      <div className={`flex items-center gap-1.5 ${align === 'right' ? 'justify-end' : align === 'center' ? 'justify-center' : ''}`}>
        <span>{label}</span>
        <button
          onClick={() => onToggle(field)}
          className={`p-1 rounded-md transition-all ${
            isActive(field)
              ? 'text-blue-600 bg-blue-100 shadow-sm'
              : 'text-gray-300 hover:text-gray-500 hover:bg-gray-200'
          }`}
          title={isActive(field) ? `필터 활성: "${filters[field]}"` : '필터'}
        >
          <Filter size={10} strokeWidth={3} />
        </button>
      </div>
      {isOpen(field) && (
        <div className="mt-1.5">
          <input
            autoFocus
            type="text"
            value={filters[field] ?? ''}
            onChange={e => onFilter(field, e.target.value)}
            placeholder={`${label} 필터...`}
            className="w-full px-2 py-1 text-[10px] border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 font-normal text-gray-700 bg-white shadow-inner"
            onClick={e => e.stopPropagation()}
          />
        </div>
      )}
    </th>
  );
}
