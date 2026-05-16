import { useState } from 'react';
import { Search } from 'lucide-react';

interface BOMItem {
  id: number;
  level: number;
  part_number: string;
  description?: string;
  qty: number;
  uom: string;
  vendor_raw?: string;
  supply_type?: string;
  path: string;
}

interface TreeNode extends BOMItem {
  children: TreeNode[];
  substitutes: TreeNode[];
}

function buildTree(items: BOMItem[]): TreeNode[] {
  const roots: TreeNode[] = [];
  const stack: TreeNode[] = [];
  const pathToNode = new Map<string, TreeNode>();

  for (const item of items) {
    const node: TreeNode = { ...item, children: [], substitutes: [] };

    if (item.level === -1) {
      // 대체품: ".S"를 제거한 path로 본부품 탐색
      const primaryPath = item.path.replace(/\.S$/, '');
      const primaryNode = pathToNode.get(primaryPath);
      if (primaryNode) {
        primaryNode.substitutes.push(node);
      }
      // ← stack에 push하지 않는다. 절대로.
      continue;
    }

    pathToNode.set(item.path, node);

    if (item.level === 0) {
      roots.push(node);
      stack.length = 0;
      stack.push(node);
    } else {
      while (stack.length > 0 && stack[stack.length - 1].level >= item.level) {
        stack.pop();
      }
      if (stack.length > 0) {
        stack[stack.length - 1].children.push(node);
      } else {
        roots.push(node);
      }
      stack.push(node);
    }
  }

  return roots;
}

function getInitialCollapsed(items: BOMItem[]): Set<string> {
  const collapsed = new Set<string>();
  for (const item of items) {
    if (item.level >= 2) {
      collapsed.add(item.path);
    }
  }
  return collapsed;
}

function TreeRow({
  node,
  collapsed,
  onToggle,
  depth,
}: {
  node: TreeNode;
  collapsed: Set<string>;
  onToggle: (path: string) => void;
  depth: number;
}) {
  const hasChildren = node.children.length > 0;
  const isCollapsed = collapsed.has(node.path);

  return (
    <>
      <tr className={`border-b transition-colors ${depth % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'} hover:bg-blue-50/40`}>
        <td className="px-2 py-1.5 w-8 text-center border-r text-[10px] text-gray-400 font-mono">
          {node.level}
        </td>
        <td className="py-1.5 pr-3">
          <div className="flex items-center gap-1" style={{ paddingLeft: `${Math.max(0, depth) * 1.25}rem` }}>
            {hasChildren ? (
              <button
                onClick={() => onToggle(node.path)}
                className="w-4 h-4 flex items-center justify-center text-gray-400 hover:text-blue-600 shrink-0 transition-transform duration-200"
              >
                <span className="text-[10px] font-bold">{isCollapsed ? '▶' : '▼'}</span>
              </button>
            ) : (
              <span className="w-4 shrink-0" />
            )}
            <span className="font-mono text-xs text-gray-800">{node.part_number}</span>
          </div>
        </td>
        <td className="py-1.5 px-2 text-xs text-gray-600 max-w-xs truncate" title={node.description}>
          {node.description || '-'}
        </td>
        <td className="py-1.5 px-2 text-xs text-right text-gray-700 font-mono whitespace-nowrap">
          {node.qty.toLocaleString()} <span className="text-[10px] text-gray-400">{node.uom}</span>
        </td>
        <td className="py-1.5 px-2 text-xs text-center">
          {node.supply_type && (
            <span className="bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded text-[9px] font-medium uppercase">
              {node.supply_type}
            </span>
          )}
        </td>
        <td className="py-1.5 px-2 text-xs text-gray-500 max-w-[150px] truncate" title={node.vendor_raw}>
          {node.vendor_raw || '-'}
        </td>
      </tr>

      {/* 대체품 행들: 본부품 바로 아래, 동일한 들여쓰기 + 대체 badge */}
      {node.substitutes.map((sub) => (
        <tr key={`${sub.id}-${sub.path}`} className="border-b bg-yellow-50/60 hover:bg-yellow-100/50">
          <td className="px-2 py-1.5 w-8 text-center border-r text-[10px] text-yellow-600 font-mono font-bold">
            S
          </td>
          <td className="py-1.5 pr-3">
            <div className="flex items-center gap-1" style={{ paddingLeft: `${Math.max(0, depth) * 1.25 + 1.25}rem` }}>
              <span className="w-4 shrink-0" />
              <span className="font-mono text-xs text-yellow-800 font-semibold">{sub.part_number}</span>
              <span className="text-[8px] bg-yellow-200 text-yellow-800 px-1.5 py-0.5 rounded font-bold uppercase tracking-tighter ml-1">
                대체
              </span>
            </div>
          </td>
          <td className="py-1.5 px-2 text-xs text-yellow-700 max-w-xs truncate" title={sub.description}>
            {sub.description || '-'}
          </td>
          <td className="py-1.5 px-2 text-xs text-right text-yellow-700 font-mono whitespace-nowrap">
            {sub.qty.toLocaleString()} <span className="text-[10px] text-yellow-500">{sub.uom}</span>
          </td>
          <td className="py-1.5 px-2 text-xs text-center">
            {sub.supply_type && (
              <span className="bg-yellow-100 text-yellow-600 px-1.5 py-0.5 rounded text-[9px] font-medium uppercase">
                {sub.supply_type}
              </span>
            )}
          </td>
          <td className="py-1.5 px-2 text-xs text-yellow-600 max-w-[150px] truncate" title={sub.vendor_raw}>
            {sub.vendor_raw || '-'}
          </td>
        </tr>
      ))}

      {/* 자식 행들 (collapsed 상태일 때 숨김) */}
      {!isCollapsed && node.children.map((child) => (
        <TreeRow
          key={`${child.id}-${child.path}`}
          node={child}
          collapsed={collapsed}
          onToggle={onToggle}
          depth={depth + 1}
        />
      ))}
    </>
  );
}

function FlatRow({ item }: { item: BOMItem }) {
  const isSubstitute = item.level < 0;
  return (
    <tr className={`border-b hover:bg-blue-50/40 ${isSubstitute ? 'bg-yellow-50/60' : ''}`}>
      <td className="px-2 py-1.5 w-8 text-center border-r text-[10px] text-gray-400 font-mono">
        {isSubstitute ? <span className="text-yellow-600 font-bold">S</span> : item.level}
      </td>
      <td className="py-1.5 pr-3 pl-4">
        <div className="flex items-center gap-2">
          <span className={`font-mono text-xs ${isSubstitute ? 'text-yellow-800 font-semibold' : 'text-gray-800'}`}>
            {item.part_number}
          </span>
          {isSubstitute && (
            <span className="text-[8px] bg-yellow-200 text-yellow-800 px-1.5 py-0.5 rounded font-bold uppercase tracking-tighter">대체</span>
          )}
        </div>
      </td>
      <td className="py-1.5 px-2 text-xs text-gray-600 max-w-xs truncate">{item.description || '-'}</td>
      <td className="py-1.5 px-2 text-xs text-right text-gray-700 font-mono">{item.qty.toLocaleString()} {item.uom}</td>
      <td className="py-1.5 px-2 text-xs text-center">
        {item.supply_type && <span className="bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded text-[9px] uppercase">{item.supply_type}</span>}
      </td>
      <td className="py-1.5 px-2 text-xs text-gray-500 truncate max-w-[150px]">{item.vendor_raw || '-'}</td>
    </tr>
  );
}

export function BOMTree({ items }: { items: BOMItem[] }) {
  const [flatSearch, setFlatSearch] = useState('');
  const tree = buildTree(items);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => getInitialCollapsed(items));

  const showFlat = flatSearch.trim() !== '';
  const flatFiltered = showFlat
    ? items.filter(i =>
        i.part_number.toLowerCase().includes(flatSearch.toLowerCase()) ||
        (i.description ?? '').toLowerCase().includes(flatSearch.toLowerCase()) ||
        (i.vendor_raw ?? '').toLowerCase().includes(flatSearch.toLowerCase())
      )
    : [];

  const onToggle = (path: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const expandAll = () => setCollapsed(new Set());
  const collapseAll = () => {
    const allPaths = new Set(items.filter(i => i.level > 0).map(i => i.path));
    setCollapsed(allPaths);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between gap-4 mb-4 shrink-0">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
          <input
            type="text"
            value={flatSearch}
            onChange={e => setFlatSearch(e.target.value)}
            placeholder="부품명, 품번, 협력사로 검색..."
            className="pl-9 pr-8 py-1.5 w-full border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white shadow-sm transition-all"
          />
          {flatSearch && (
            <button onClick={() => setFlatSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-600 transition-colors">✕</button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {showFlat ? (
            <span className="text-xs text-blue-600 font-bold bg-blue-50 px-2 py-1 rounded border border-blue-100 animate-in fade-in">
              {flatFiltered.length}건 매칭됨
            </span>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={expandAll}
                className="text-[11px] text-blue-600 font-bold hover:bg-blue-50 px-2 py-1 rounded border border-blue-100 transition-colors"
              >
                전체 펼치기
              </button>
              <button
                onClick={collapseAll}
                className="text-[11px] text-gray-500 font-bold hover:bg-gray-100 px-2 py-1 rounded border border-gray-200 transition-colors"
              >
                전체 접기
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-auto border rounded-xl bg-white shadow-inner">
        <table className="w-full min-w-[800px] text-sm border-collapse relative">
          <thead className="sticky top-0 bg-gray-100 z-10 shadow-sm">
            <tr className="border-b">
              <th className="px-2 py-2 text-center text-[10px] font-black text-gray-400 uppercase w-10 border-r">Lv</th>
              <th className="py-2 pr-3 text-left text-[11px] font-bold text-gray-500 pl-4">품번 (Part Number)</th>
              <th className="px-2 py-2 text-left text-[11px] font-bold text-gray-500">품명 (Description)</th>
              <th className="px-2 py-2 text-right text-[11px] font-bold text-gray-500">소요량</th>
              <th className="px-2 py-2 text-center text-[11px] font-bold text-gray-500">공급유형</th>
              <th className="px-2 py-2 text-left text-[11px] font-bold text-gray-500">협력사</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {showFlat
              ? flatFiltered.map((item) => <FlatRow key={item.id} item={item} />)
              : tree.map((root) => (
                  <TreeRow
                    key={`${root.id}-${root.path}`}
                    node={root}
                    collapsed={collapsed}
                    onToggle={onToggle}
                    depth={0}
                  />
                ))}
            {(showFlat ? flatFiltered.length : tree.length) === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-32 text-gray-300">
                  <div className="flex flex-col items-center gap-2">
                    <Search size={48} className="opacity-20" />
                    <p className="text-sm font-medium">검색 결과 또는 데이터가 없습니다.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap gap-6 text-[10px] text-gray-400 border-t pt-3 shrink-0">
        {!showFlat && (
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 flex items-center justify-center border rounded text-[8px] font-bold bg-gray-50">▶</span>
            <span>클릭하여 하위 부품 접기/펼치기 (Lv 2 이상 기본 접힘)</span>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <span className="bg-yellow-200 px-1.5 py-0.5 rounded text-yellow-800 font-bold">대체</span>
          <span>대체 부품 (Substitute)</span>
        </div>
      </div>
    </div>
  );
}
