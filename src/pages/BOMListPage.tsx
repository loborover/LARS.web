import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Button } from '../../components/ui/button';
import { TutorialBox } from '../components/TutorialBox';
import { useColumnFilter } from '../hooks/useColumnFilter';
import { FilterableHeader } from '../components/FilterableHeader';
import { Search, ChevronRight, ChevronDown, XCircle } from 'lucide-react';
import React from 'react';

interface BomModel {
  id: number;
  model_code: string;
  suffix: string;
  model_number: string;   // computed: model_code.suffix or model_code
  description: string | null;
  version: string;
}

interface ModelGroup {
  model_code: string;
  variants: BomModel[];
}

// 그룹핑 함수
function groupModels(models: BomModel[]): ModelGroup[] {
  const map = new Map<string, BomModel[]>();
  for (const m of models) {
    const arr = map.get(m.model_code) ?? [];
    arr.push(m);
    map.set(m.model_code, arr);
  }
  return Array.from(map.entries())
    .map(([model_code, variants]) => ({ model_code, variants }))
    .sort((a, b) => a.model_code.localeCompare(b.model_code));
}

export default function BOMListPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: models = [], isLoading } = useQuery<BomModel[]>({
    queryKey: ['bom-models', debouncedSearch],
    queryFn: async () => {
      const res = await apiClient.get('/bom/models', { params: { search: debouncedSearch } });
      return res.data;
    }
  });

  const filterProps = useColumnFilter(models);
  const { filtered: filteredModels, hasAnyFilter, clearAll } = filterProps;

  const toggleGroup = (model_code: string) => {
    setCollapsedGroups(prev => {
      const next = new Set(prev);
      if (next.has(model_code)) next.delete(model_code);
      else next.add(model_code);
      return next;
    });
  };

  const groups = useMemo(() => groupModels(filteredModels), [filteredModels]);

  return (
    <div className="flex flex-col h-full">
      {/* Sticky 머릿말 */}
      <div className="sticky top-0 z-20 bg-gray-50 pb-3 space-y-3">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">BOM (자재명세서)</h1>
          {hasAnyFilter && (
            <Button variant="ghost" size="sm" onClick={clearAll} className="text-red-500 hover:text-red-700 font-bold flex gap-1 items-center">
              <XCircle size={14} /> 필터 초기화
            </Button>
          )}
        </div>

        <TutorialBox pageKey="bom-list">
          BOM 파일을 Import하면 모델 목록이 표시됩니다. 같은 모델명이라도 Suffix가 다르면 별개의 구성을 가집니다.
        </TutorialBox>

        <div className="flex items-center gap-4 bg-white p-3 rounded-lg shadow-sm border">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="모델번호 또는 Suffix 검색..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2 border rounded-md w-80 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
          {models.length > 0 && (
            <div className="text-xs text-gray-400 font-medium">
              총 {models.length}개 Variant ({groupModels(models).length}개 모델 그룹) / {filteredModels.length}개 표시
            </div>
          )}
        </div>
      </div>

      {/* 스크롤 콘텐츠 */}
      <div className="flex-1 min-h-0 mt-2">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
            <div className="max-h-[calc(100vh-250px)] overflow-auto">
              <table className="w-full text-sm border-collapse">
                <thead className="sticky top-0 bg-gray-50 z-10 border-b">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-bold text-gray-600">모델 번호 / Suffix</th>
                    <FilterableHeader label="설명" field="description" {...filterProps} />
                    <FilterableHeader label="버전" field="version" {...filterProps} className="w-24" align="center" />
                    <th className="px-4 py-2.5 text-center font-bold text-gray-600 w-24">작업</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {groups.map((group) => {
                    const isMulti = group.variants.length > 1 || group.variants.some(v => v.suffix);
                    const isCollapsed = collapsedGroups.has(group.model_code);

                    return (
                      <React.Fragment key={group.model_code}>
                        {/* 그룹 헤더 행 */}
                        {isMulti && (
                          <tr
                            onClick={() => toggleGroup(group.model_code)}
                            className="bg-gray-50/80 cursor-pointer hover:bg-blue-50 select-none transition-colors"
                          >
                            <td className="px-4 py-2.5 font-black text-gray-800 flex items-center gap-2">
                              <span className="text-blue-500">
                                {isCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
                              </span>
                              <span>{group.model_code}</span>
                              <span className="text-[10px] bg-white border border-gray-200 text-gray-500 px-1.5 py-0.5 rounded-full font-bold">
                                {group.variants.length} variants
                              </span>
                            </td>
                            <td colSpan={3} />
                          </tr>
                        )}

                        {/* Variant 행들 */}
                        {!isCollapsed && group.variants.map((model) => (
                          <tr
                            key={model.id}
                            className="hover:bg-blue-50/30 transition-colors group"
                          >
                            <td className={`px-4 py-2 font-medium ${isMulti ? 'pl-10' : ''}`}>
                              {isMulti ? (
                                <div className="flex items-center gap-1.5">
                                  <span className="text-gray-300 text-xs font-mono">{model.model_code}</span>
                                  <span className="w-1 h-1 bg-gray-200 rounded-full"></span>
                                  {model.suffix ? (
                                    <span className="font-bold text-blue-700">.{model.suffix}</span>
                                  ) : (
                                    <span className="text-gray-400 italic text-xs">(no suffix)</span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-blue-600 font-bold">{model.model_number}</span>
                              )}
                            </td>
                            <td className="px-4 py-2 text-gray-600 text-xs truncate max-w-md">{model.description || '-'}</td>
                            <td className="px-4 py-2 text-gray-400 text-center text-[10px] font-mono">{model.version}</td>
                            <td className="px-4 py-2 text-center">
                              <button
                                onClick={() => navigate(`/bom/${encodeURIComponent(model.model_number)}`)}
                                className="text-xs text-blue-600 font-semibold hover:underline px-3 py-1 rounded-md hover:bg-blue-50 transition-all border border-transparent hover:border-blue-100"
                              >
                                상세보기
                              </button>
                            </td>
                          </tr>
                        ))}
                      </React.Fragment>
                    );
                  })}

                  {groups.length === 0 && (
                    <tr>
                      <td colSpan={4} className="text-center py-24 text-gray-400">
                        <div className="flex flex-col items-center gap-2">
                          <Search size={40} className="text-gray-200" />
                          <p>검색 결과가 없습니다. BOM을 Import 하세요.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
