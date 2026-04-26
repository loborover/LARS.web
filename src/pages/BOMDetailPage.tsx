import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Button } from '../../components/ui/button';
import { BOMTree } from '../components/bom/BOMTree';

export default function BOMDetailPage() {
  const { modelCode } = useParams();
  const navigate = useNavigate();
  const [reverseSearch, setReverseSearch] = useState('');
  const [reverseResult, setReverseResult] = useState<any>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['bom-detail', modelCode],
    queryFn: async () => {
      const res = await apiClient.get(`/bom/models/${modelCode}`);
      return res.data;
    },
    enabled: !!modelCode,
  });

  const handleReverseLookup = async () => {
    if (!reverseSearch) return;
    try {
      const res = await apiClient.get('/bom/reverse', { params: { part_number: reverseSearch } });
      setReverseResult(res.data.models);
    } catch (e) {
      console.error(e);
      setReverseResult([]);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button variant="outline" onClick={() => navigate('/bom')}>← 목록으로</Button>
        <h1 className="text-2xl font-bold">BOM 상세: {modelCode}</h1>
      </div>

      <div className="bg-white p-4 rounded shadow">
        <h2 className="text-lg font-semibold mb-4">역조회 (Where-used)</h2>
        <div className="flex space-x-2">
          <input
            type="text"
            placeholder="부품번호 입력..."
            value={reverseSearch}
            onChange={(e) => setReverseSearch(e.target.value)}
            className="p-2 border rounded"
          />
          <Button onClick={handleReverseLookup}>조회</Button>
        </div>
        {reverseResult && (
          <div className="mt-4">
            <h3 className="text-md font-medium">사용된 모델 ({reverseResult.length}건):</h3>
            <ul className="list-disc pl-5 mt-2">
              {reverseResult.map((m: any) => (
                <li key={m.id} className="cursor-pointer text-blue-600 hover:underline" onClick={() => navigate(`/bom/${m.model_code}`)}>
                  {m.model_code}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {isLoading ? (
        <div>Loading BOM structure...</div>
      ) : data ? (
        <div className="bg-white rounded shadow p-4 overflow-x-auto">
          <BOMTree items={data.items} />
        </div>
      ) : (
        <div>모델을 찾을 수 없습니다.</div>
      )}
    </div>
  );
}
