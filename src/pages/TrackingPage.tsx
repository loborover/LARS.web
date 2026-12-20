// 물류 이동이력: 규격 용기 단위로 위치 간 이동을 수동 기록하고, 이력과 소요시간을 봅니다.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import MoveEntryTab from '../components/tracking/MoveEntryTab';
import HistoryTab from '../components/tracking/HistoryTab';
import LeadTimeTab from '../components/tracking/LeadTimeTab';
import MasterDataTab from '../components/tracking/MasterDataTab';

const TABS = [
  { key: 'entry', label: '이동 입력', el: <MoveEntryTab /> },
  { key: 'history', label: '이동 이력', el: <HistoryTab /> },
  { key: 'leadtime', label: '구간 소요시간', el: <LeadTimeTab /> },
  { key: 'master', label: '기준정보', el: <MasterDataTab /> },
] as const;

export default function TrackingPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>(() => (localStorage.getItem('tracking.tab') as never) || 'entry');
  const select = (k: typeof tab) => { setTab(k); localStorage.setItem('tracking.tab', k); };
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <button onClick={() => navigate('/logistics')} className="flex items-center gap-1 text-xs text-gray-500 hover:text-blue-600">
            <ChevronLeft size={14} /> 물류 현황
          </button>
          <h1 className="text-2xl font-bold">물류 이동이력</h1>
          <p className="text-sm text-gray-500">용기(대차·박스·Hand-Carry·Pallet 등)가 어느 위치에서 어느 위치로 언제 옮겨졌는지 기록하고, 구간별 소요시간을 확인합니다.</p>
        </div>
      </div>
      <div className="flex gap-1 border-b">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => select(t.key)}
            className={`px-4 py-2 text-sm -mb-px border-b-2 ${tab === t.key ? 'border-blue-600 text-blue-700 font-semibold' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>
            {t.label}
          </button>
        ))}
      </div>
      {TABS.find((t) => t.key === tab)?.el}
    </div>
  );
}
