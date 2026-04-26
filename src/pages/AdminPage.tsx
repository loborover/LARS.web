import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/table';
import { Button } from '../../components/ui/button';
import { useAuthStore } from '../stores/auth';

export default function AdminPage() {
  const { user } = useAuthStore();
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('viewer');
  const queryClient = useQueryClient();

  const { data: users, isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const res = await apiClient.get('/admin/users');
      return res.data;
    },
    enabled: user?.role === 'admin'
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      await apiClient.post('/admin/users', { email, display_name: displayName, role, password });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setEmail('');
      setDisplayName('');
      setPassword('');
      setRole('viewer');
      alert('사용자 생성 완료');
    },
    onError: (e: any) => {
      alert(e.response?.data?.detail || '오류 발생');
    }
  });

  if (user?.role !== 'admin') {
    return <div className="p-8 text-center text-red-600 font-bold">접근 권한 없음 (Admin Only)</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">관리자 설정</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-white rounded shadow overflow-x-auto p-4">
          <h2 className="text-lg font-bold mb-4">사용자 목록</h2>
          {isLoading ? <div>Loading...</div> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>이메일</TableHead>
                  <TableHead>이름</TableHead>
                  <TableHead>권한</TableHead>
                  <TableHead>상태</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users?.map((u: any) => (
                  <TableRow key={u.id}>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>{u.display_name}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded text-xs ${u.role === 'admin' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'}`}>
                        {u.role}
                      </span>
                    </TableCell>
                    <TableCell>{u.is_active ? '활성' : '비활성'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>

        <div className="bg-white rounded shadow p-4">
          <h2 className="text-lg font-bold mb-4">신규 사용자 생성</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm mb-1">이메일</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full border p-2 rounded" />
            </div>
            <div>
              <label className="block text-sm mb-1">이름</label>
              <input type="text" value={displayName} onChange={e => setDisplayName(e.target.value)} className="w-full border p-2 rounded" />
            </div>
            <div>
              <label className="block text-sm mb-1">비밀번호</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full border p-2 rounded" />
            </div>
            <div>
              <label className="block text-sm mb-1">권한 (Role)</label>
              <select value={role} onChange={e => setRole(e.target.value)} className="w-full border p-2 rounded bg-white">
                <option value="viewer">Viewer</option>
                <option value="internal">Internal</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <Button onClick={() => createMutation.mutate()} className="w-full" disabled={!email || !password || createMutation.isPending}>
              {createMutation.isPending ? '생성 중...' : '생성'}
            </Button>
          </div>
        </div>

        <div className="md:col-start-3">
           <AIConfigSection />
        </div>
      </div>
    </div>
  );
}

function AIConfigSection() {
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  const { data: aiConfig, isLoading } = useQuery({
    queryKey: ['admin-ai-config'],
    queryFn: async () => {
      const res = await apiClient.get('/admin/ai-config');
      return res.data;
    }
  });

  const runTest = async () => {
    setIsTesting(true);
    try {
      const res = await apiClient.post('/admin/ai-config/test');
      setTestResult(res.data);
    } catch (e: any) {
      setTestResult({ success: false, message: e.response?.data?.detail || '연결 테스트 중 오류 발생' });
    } finally {
      setIsTesting(false);
    }
  };

  if (isLoading) return <div className="p-4 bg-white rounded shadow">AI 설정 로딩 중...</div>;

  return (
    <div className="bg-white rounded shadow p-4">
      <h2 className="text-lg font-bold mb-4">AI 서비스 설정</h2>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-gray-500">현재 모드:</span>
            <span className={`ml-2 px-2 py-0.5 rounded text-xs font-medium ${
              aiConfig?.ai_mode === 'disabled' ? 'bg-gray-100 text-gray-600' :
              aiConfig?.ai_mode === 'internal' ? 'bg-green-100 text-green-700' :
              aiConfig?.ai_mode === 'cloud' ? 'bg-blue-100 text-blue-700' :
              'bg-yellow-100 text-yellow-700'
            }`}>{aiConfig?.ai_mode}</span>
          </div>
          {aiConfig?.ai_mode === 'internal' && (
            <div>
              <span className="text-gray-500">AI Service:</span>
              <span className="ml-2 font-mono text-xs">{aiConfig.ai_service_url}</span>
            </div>
          )}
          {aiConfig?.ai_mode === 'local' && (
            <div>
              <span className="text-gray-500">LLM Model:</span>
              <span className="ml-2 font-mono text-xs">{aiConfig.local_llm_model}</span>
            </div>
          )}
        </div>

        <Button onClick={runTest} disabled={isTesting} variant="outline" className="w-full">
          {isTesting ? '테스트 중...' : '연결 테스트'}
        </Button>

        {testResult && (
          <div className={`p-3 rounded text-sm ${testResult.success ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
            <div className="font-bold mb-1">{testResult.success ? '✓ 연결 성공' : '✗ 연결 실패'}</div>
            <div className="text-xs">{testResult.message}</div>
          </div>
        )}

        <p className="text-[10px] text-gray-400">
          * AI 모드 및 상세 주소 변경은 서버의 .env 파일을 수정하고 재시작해야 합니다.
        </p>
      </div>
    </div>
  );
}
