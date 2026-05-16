import { useState, useMemo } from 'react';
import { Printer, List } from 'lucide-react';
import React from 'react';

export interface LotRaw {
  line_code: string;
  planned_start: string | null;
  wo_number: string;
  model_number: string;
  planned_qty: number;
  input_qty: number;
  output_qty: number;
  remain_qty: number;
  daily_qty: Record<string, number>;
}

interface Props {
  lots: LotRaw[];
}

export default function DailyPlanPrintView({ lots }: Props) {
  const [activeLine, setActiveLine] = useState<string | null>(null);

  // 1. 고유 라인 목록 (정렬)
  const lines = useMemo(() => Array.from(new Set(lots.map(l => l.line_code))).sort(), [lots]);

  // 초기 라인 설정 (데이터가 있으면 첫 번째 라인 자동 선택)
  useMemo(() => {
    if (!activeLine && lines.length > 0) {
      setActiveLine(lines[0]);
    }
  }, [lines]);

  // 2. 선택된 라인 데이터 필터 및 PST 정렬
  const displayLots = useMemo(() => {
    const filtered = activeLine ? lots.filter(l => l.line_code === activeLine) : lots;
    return [...filtered].sort((a, b) => {
      if (!a.planned_start) return 1;
      if (!b.planned_start) return -1;
      return a.planned_start.localeCompare(b.planned_start);
    });
  }, [lots, activeLine]);

  // 3. 동적 날짜 컬럼 추출 (해당 라인의 모든 daily_qty key)
  const dateColumns = useMemo(() => {
    return Array.from(new Set(displayLots.flatMap(l => Object.keys(l.daily_qty)))).sort();
  }, [displayLots]);

  if (displayLots.length === 0 && lines.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-400 bg-white rounded-xl border border-dashed">
        <List size={48} className="opacity-10 mb-2" />
        <p>데이터가 없습니다. 배치를 선택하거나 필터를 확인하세요.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* 탭 컨트롤: 인쇄 시 제외 */}
      <div className="no-print flex items-center justify-between mb-4 bg-white p-3 rounded-xl border shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-tighter ml-2">라인 선택:</span>
          <div className="flex bg-gray-100 p-1 rounded-lg border">
            {lines.map(line => (
              <button
                key={line}
                onClick={() => setActiveLine(line)}
                className={`px-4 py-1.5 text-xs font-black rounded-md transition-all ${
                  activeLine === line 
                    ? 'bg-white text-blue-600 shadow-sm' 
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                {line}
              </button>
            ))}
          </div>
        </div>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 px-5 py-2 bg-blue-600 text-white rounded-xl font-bold text-xs hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 active:scale-95"
        >
          <Printer size={16} strokeWidth={2.5} />
          엑셀 양식으로 인쇄 (A3 가로)
        </button>
      </div>

      {/* 엑셀 양식 테이블 본체 */}
      <div className="flex-1 overflow-auto bg-white border border-gray-300 shadow-2xl print:border-0 print:shadow-none">
        <table className="excel-table w-full border-collapse text-[10.5px]">
          <thead className="sticky top-0 z-20 shadow-sm">
            {/* ROW 1: Excel Header Row 1 (대분류) */}
            <tr className="bg-[#D9D9D9] text-gray-800 font-bold h-10">
              <th className="border border-gray-400 px-2 text-center min-w-[120px]">투입시점</th>
              <th className="border border-gray-400 px-2 text-center min-w-[80px]">W/O</th>
              <th className="border border-gray-400 px-2 text-center min-w-[150px]">부품번호</th>
              <th className="border border-gray-400 px-2 text-center" colSpan={3}>수량</th>
              <th className="border border-gray-400 px-2 text-center bg-[#EFEFEF] w-20">Connecter</th>
              {dateColumns.length > 0 && (
                <th className="border border-gray-400 px-2 text-center" colSpan={dateColumns.length}>
                  {dateColumns[0].split('-')[1]}월
                </th>
              )}
              <th className="border border-gray-400 px-4 text-center bg-gray-800 text-yellow-300 min-w-[100px]">
                {activeLine}-Line
              </th>
            </tr>

            {/* ROW 2: Excel Header Row 2 (세부항목) */}
            <tr className="bg-[#EFEFEF] text-gray-700 font-bold h-8">
              <th className="border border-gray-400"></th>
              <th className="border border-gray-400"></th>
              <th className="border border-gray-400"></th>
              <th className="border border-gray-400 px-2 text-center w-16">계획</th>
              <th className="border border-gray-400 px-2 text-center w-16 text-green-700">IN</th>
              <th className="border border-gray-400 px-2 text-center w-16 text-blue-700">OUT</th>
              <th className="border border-gray-400 bg-white"></th>
              {dateColumns.map(d => (
                <th key={d} className="border border-gray-400 px-1 text-center min-w-[45px] font-mono text-[9px]">
                  {d.split('-')[2]}일
                </th>
              ))}
              <th className="border border-gray-400"></th>
            </tr>

            {/* ROW 3: Excel Summary Row (Σ 합계) */}
            <tr className="bg-[#FFF2CC] text-gray-900 font-black h-10 border-b-2 border-gray-500">
              <td className="border border-gray-400"></td>
              <td className="border border-gray-400"></td>
              <td className="border border-gray-400 text-right pr-4 text-[9px] uppercase tracking-widest text-gray-500">Σ Total</td>
              <td className="border border-gray-400 text-right px-2">
                {displayLots.reduce((s, l) => s + l.planned_qty, 0).toLocaleString()}
              </td>
              <td className="border border-gray-400 text-right px-2 text-green-700">
                {displayLots.reduce((s, l) => s + l.input_qty, 0).toLocaleString()}
              </td>
              <td className="border border-gray-400 text-right px-2 text-blue-700">
                {displayLots.reduce((s, l) => s + l.output_qty, 0).toLocaleString()}
              </td>
              <td className="border border-gray-400 bg-white"></td>
              {dateColumns.map(d => (
                <td key={d} className="border border-gray-400 text-right px-1 font-bold text-[#C00000]">
                  {displayLots.reduce((s, l) => s + (l.daily_qty[d] || 0), 0).toLocaleString()}
                </td>
              ))}
              <td className="border border-gray-400 bg-[#FFF2CC]"></td>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-300">
            {displayLots.map((lot, idx) => (
              <tr key={idx} className="h-9 hover:bg-blue-50/50 transition-colors group">
                {/* 투입시점 (PST) */}
                <td className="border border-gray-300 px-2 text-gray-500 font-mono text-[9.5px]">
                  {lot.planned_start ? lot.planned_start.slice(0, 16).replace('T', ' ') : '-'}
                </td>
                {/* W/O (제번) */}
                <td className="border border-gray-300 px-2 font-mono font-bold text-gray-800 text-center">
                  {lot.wo_number}
                </td>
                {/* 부품번호 (Model.Suffix) */}
                <td className="border border-gray-300 px-2 text-blue-700 font-bold">
                  {lot.model_number}
                </td>
                {/* 계획수량 */}
                <td className="border border-gray-300 px-2 text-right font-bold text-gray-700">
                  {lot.planned_qty.toLocaleString()}
                </td>
                {/* IN 실적 */}
                <td className={`border border-gray-300 px-2 text-right font-medium ${lot.input_qty > 0 ? 'text-green-600' : 'text-gray-300'}`}>
                  {lot.input_qty > 0 ? lot.input_qty.toLocaleString() : '-'}
                </td>
                {/* OUT 실적 */}
                <td className={`border border-gray-300 px-2 text-right font-black ${lot.output_qty > 0 ? 'text-blue-700' : 'text-gray-300'}`}>
                  {lot.output_qty > 0 ? lot.output_qty.toLocaleString() : '-'}
                </td>
                {/* Connecter (공란) */}
                <td className="border border-gray-300 bg-gray-50/30"></td>
                {/* 일자별 계획 수량 */}
                {dateColumns.map(d => (
                  <td key={d} className={`border border-gray-300 px-1 text-right font-bold ${lot.daily_qty[d] ? 'text-gray-900 bg-yellow-50/30' : 'text-gray-200'}`}>
                    {lot.daily_qty[d] ? lot.daily_qty[d].toLocaleString() : ''}
                  </td>
                ))}
                {/* Line (끝열) */}
                <td className="border border-gray-300 px-2 text-center text-[9px] text-gray-400 font-bold bg-[#F9F9F9]">
                  {lot.line_code}
                </td>
              </tr>
            ))}
            
            {/* 하단 여백: 엑셀 느낌을 위해 빈 행 추가 */}
            {Array.from({ length: Math.max(0, 10 - displayLots.length) }).map((_, i) => (
              <tr key={`empty-${i}`} className="h-9 bg-white opacity-20">
                <td className="border border-gray-200" colSpan={7 + dateColumns.length + 1}></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .excel-table th, .excel-table td {
          border: 0.5px solid #999;
          white-space: nowrap;
        }
        @media print {
          @page { size: A3 landscape; margin: 5mm; }
          .no-print { display: none !important; }
          body { background: white !important; }
          main { padding: 0 !important; margin: 0 !important; }
          .excel-table { font-size: 8.5pt !important; width: 100% !important; }
          .excel-table th { background-color: #D9D9D9 !important; -webkit-print-color-adjust: exact; }
          .excel-table .bg-\\[#EFEFEF\\] { background-color: #EFEFEF !important; -webkit-print-color-adjust: exact; }
          .excel-table .bg-\\[#FFF2CC\\] { background-color: #FFF2CC !important; -webkit-print-color-adjust: exact; }
          .excel-table tr { page-break-inside: avoid; }
          thead { display: table-header-group; }
        }
      `}} />
    </div>
  );
}
