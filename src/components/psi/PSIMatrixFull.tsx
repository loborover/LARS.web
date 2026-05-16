import React from 'react';
import { PsiRowFull } from '../../types/logistics';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';

interface Props {
  data: PsiRowFull[];
}

export const PSIMatrixFull: React.FC<Props> = ({ data }) => {
  const queryClient = useQueryClient();
  const dateHeaders = data.length > 0 ? data[0].date_headers : [];

  const weekGroups: { week: number, count: number }[] = [];
  if (dateHeaders.length > 0) {
    let currentWeek = dateHeaders[0].week;
    let count = 0;
    dateHeaders.forEach((h, i) => {
      if (h.week === currentWeek) {
        count++;
      } else {
        weekGroups.push({ week: currentWeek, count });
        currentWeek = h.week;
        count = 1;
      }
      if (i === dateHeaders.length - 1) {
        weekGroups.push({ week: currentWeek, count });
      }
    });
  }

  const inventoryMutation = useMutation({
    mutationFn: async ({ itemId, inventory, defect }: { itemId: number, inventory: number, defect: number }) => {
      await apiClient.put(`/psi/item/${itemId}/inventory`, { inventory_qty: inventory, defect_qty: defect });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['psi-matrix-full'] });
    }
  });

  const pickMutation = useMutation({
    mutationFn: async ({ itemId, isPicked }: { itemId: number, isPicked: boolean }) => {
      await apiClient.patch(`/psi/item/${itemId}/pick`, { is_picked: isPicked });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['psi-matrix-full'] });
    }
  });

  const handleInventoryBlur = (itemId: number, inventory: number, defect: number) => {
    inventoryMutation.mutate({ itemId, inventory, defect });
  };

  const handlePickToggle = (itemId: number, current: boolean) => {
    pickMutation.mutate({ itemId, isPicked: !current });
  };

  if (data.length === 0) {
    return <div className="p-8 text-center text-gray-500">데이터가 없습니다. 필터를 조정해 보세요.</div>;
  }

  return (
    <div className="border rounded-lg overflow-hidden bg-white shadow-sm flex flex-col h-full">
      <div className="overflow-auto relative flex-1">
        <table className="border-collapse text-xs table-fixed w-full">
          <thead className="bg-gray-100 sticky top-0 z-30">
            <tr>
              <th className="border-b border-r p-2 w-[50px] sticky left-0 z-40 bg-gray-100">Pick</th>
              <th className="border-b border-r p-2 w-[120px] sticky left-[50px] z-40 bg-gray-100">품번</th>
              <th className="border-b border-r p-2 w-[150px] sticky left-[170px] z-40 bg-gray-100">품명 / TechSpec</th>
              <th className="border-b border-r p-2 w-[120px] sticky left-[320px] z-40 bg-gray-100">공급사 (1/2차)</th>
              <th className="border-b border-r p-2 w-[80px] sticky left-[440px] z-40 bg-gray-100">재고/불량</th>
              {weekGroups.map((wg, i) => (
                <th key={i} colSpan={wg.count} className="border-b border-r p-1 text-center bg-blue-50 text-blue-800 font-bold">
                  W{wg.week}
                </th>
              ))}
            </tr>
            <tr>
              <th className="border-b border-r sticky left-0 z-40 bg-gray-100"></th>
              <th className="border-b border-r sticky left-[50px] z-40 bg-gray-100"></th>
              <th className="border-b border-r sticky left-[170px] z-40 bg-gray-100"></th>
              <th className="border-b border-r sticky left-[320px] z-40 bg-gray-100"></th>
              <th className="border-b border-r sticky left-[440px] z-40 bg-gray-100"></th>
              {dateHeaders.map((h, i) => (
                <th key={i} className={`border-b border-r p-1 text-center min-w-[70px] ${h.label === 'D+0' ? 'bg-yellow-100' : ''}`}>
                  <div className="text-[10px] text-gray-500">{h.label === 'D+0' ? 'D-Day' : h.label}</div>
                  <div>{h.date.slice(8, 10)}일</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row) => {
              const isPicked = row.is_picked;
              return (
                <React.Fragment key={row.item_id}>
                  <tr className={`hover:bg-gray-50 transition-colors ${isPicked ? 'border-l-4 border-l-blue-500' : ''}`}>
                    <td className="border-b border-r p-1 text-center sticky left-0 z-20 bg-white">
                      <input 
                        type="checkbox" 
                        checked={isPicked} 
                        onChange={() => handlePickToggle(row.item_id, isPicked)}
                        className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                      />
                    </td>
                    <td className="border-b border-r p-2 font-bold text-blue-700 sticky left-[50px] z-20 bg-white truncate">
                      {row.part_number}
                    </td>
                    <td className="border-b border-r p-2 sticky left-[170px] z-20 bg-white truncate">
                      {row.description}
                    </td>
                    <td className="border-b border-r p-2 sticky left-[320px] z-20 bg-white truncate text-gray-600">
                      {row.vendor_raw || '-'}
                    </td>
                    <td className="border-b border-r p-1 sticky left-[440px] z-20 bg-white">
                      <input 
                        type="number" 
                        className="w-full bg-blue-50 text-center font-bold focus:bg-white border-none focus:ring-1 focus:ring-blue-400 rounded"
                        defaultValue={row.inventory_qty}
                        onBlur={(e) => handleInventoryBlur(row.item_id, parseFloat(e.target.value), row.defect_qty)}
                      />
                    </td>
                    {dateHeaders.map((h) => {
                      const demand = row.daily_demand[h.label] || 0;
                      let bgClass = '';
                      if (demand > 0) {
                        bgClass = demand > row.inventory_qty ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700';
                      } else {
                        bgClass = 'text-gray-300';
                      }
                      return (
                        <td key={h.date} className={`border-b border-r p-2 text-center font-medium ${bgClass}`}>
                          {demand > 0 ? demand.toLocaleString() : '-'}
                        </td>
                      );
                    })}
                  </tr>
                  <tr className={`bg-gray-50/50 hover:bg-gray-100 transition-colors ${isPicked ? 'border-l-4 border-l-blue-500' : ''}`}>
                    <td className="border-b border-r sticky left-0 z-20 bg-gray-50"></td>
                    <td className="border-b border-r p-2 text-[10px] text-gray-500 sticky left-[50px] z-20 bg-gray-50 truncate">
                      Lv.{row.level} / {row.supply_type || '-'}
                    </td>
                    <td className="border-b border-r p-2 text-[10px] text-gray-400 italic sticky left-[170px] z-20 bg-gray-50 truncate">
                      {row.tech_spec || '-'}
                    </td>
                    <td className="border-b border-r p-2 text-[10px] text-gray-400 sticky left-[320px] z-20 bg-gray-50 truncate">
                      {row.lower_vendor_raw || '-'}
                    </td>
                    <td className="border-b border-r p-1 sticky left-[440px] z-20 bg-gray-50">
                      <input 
                        type="number" 
                        className="w-full bg-red-50 text-center text-red-600 focus:bg-white border-none focus:ring-1 focus:ring-red-400 rounded"
                        defaultValue={row.defect_qty}
                        onBlur={(e) => handleInventoryBlur(row.item_id, row.inventory_qty, parseFloat(e.target.value))}
                      />
                    </td>
                    {dateHeaders.map((h) => {
                      const demand = row.daily_demand[h.label] || 0;
                      return (
                        <td key={h.date} className={`border-b border-r p-2 text-center opacity-30`}>
                          {demand > 0 ? demand.toLocaleString() : ''}
                        </td>
                      );
                    })}
                  </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
