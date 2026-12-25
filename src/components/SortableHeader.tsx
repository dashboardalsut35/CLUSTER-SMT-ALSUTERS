import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { SortConfig, SortKey } from '../types/smt';

interface SortableHeaderProps {
  label: string;
  sortKey: SortKey;
  currentSort: SortConfig;
  onSort: (key: SortKey) => void;
  align?: 'left' | 'right' | 'center';
  className?: string;
}

export function SortableHeader({
  label,
  sortKey,
  currentSort,
  onSort,
  align = 'left',
  className = '',
}: SortableHeaderProps) {
  const isActive = currentSort.key === sortKey;
  const alignClass =
    align === 'right'
      ? 'justify-end text-right'
      : align === 'center'
      ? 'justify-center text-center'
      : 'justify-start text-left';

  return (
    <th className={`px-4 py-3 whitespace-nowrap ${className}`}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`inline-flex items-center gap-1 text-[12px] font-semibold tracking-normal transition-colors cursor-pointer whitespace-nowrap shrink-0 ${alignClass} ${
          isActive ? 'text-navy-900' : 'text-slate-500 hover:text-slate-900'
        }`}
      >
        <span>{label}</span>
        {isActive ? (
          currentSort.dir === 'asc' ? (
            <ArrowUp className="h-3.5 w-3.5 shrink-0 text-navy-900" aria-hidden="true" />
          ) : (
            <ArrowDown className="h-3.5 w-3.5 shrink-0 text-navy-900" aria-hidden="true" />
          )
        ) : (
          <ArrowUpDown className="h-3 w-3 shrink-0 opacity-40" aria-hidden="true" />
        )}
      </button>
    </th>
  );
}
