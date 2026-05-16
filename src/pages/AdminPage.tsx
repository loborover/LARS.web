import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/table';
import { Button } from '../../components/ui/button';
import { useAuthStore } from '../stores/auth';
import { User, UserPlus, Shield, Activity, Edit2, Key, Save, X, Phone, Building2, Briefcase } from 'lucide-react';
import React from 'react';

export default function AdminPage() {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'list' | 'create' | 'ai'>('list');
  
  if (user?.role !== 'admin') {
    return <div className="p-8 text-center text-red-600 font-bold">접근 권한 없음 (Admin Only)</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 border-b pb-4">
        <div className="p-3 bg-gray-900 rounded-2xl shadow-lg">
          <Shield size={28} className="text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-gray-800 tracking-tight uppercase">System Administration</h1>
          <p className="text-sm text-gray-500 font-medium">사용자 관리 및 시스템 설정</p>
        </div>
      </div>

      <div className="flex bg-white rounded-xl shadow-sm border p-1 w-fit">
        <TabButton active={activeTab === 'list'} onClick={() => setActiveTab('list')} icon={<User size={16} />} label="사용자 목록" />
        <TabButton active={activeTab === 'create'} onClick={() => setActiveTab('create')} icon={<UserPlus size={16} />} label="신규 생성" />
        <TabButton active={activeTab === 'ai'} onClick={() => setActiveTab('ai')} icon={<Activity size={16} />} label="AI 설정 및 진단" />
      </div>

      <div className="mt-4">
        {activeTab === 'list' && <UserListSection />}
        {activeTab === 'create' && <UserCreateSection onSuccess={() => setActiveTab('list')} />}
        {activeTab === 'ai' && <AIConfigSection />}
      </div>
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-6 py-2 rounded-lg text-sm font-bold transition-all ${
        active ? 'bg-blue-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function UserListSection() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<any>({});

  const { data: users, isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => (await apiClient.get('/admin/users')).data,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: any }) => apiClient.put(`/admin/users/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setEditingId(null);
    }
  });

  const resetPwMutation = useMutation({
    mutationFn: async ({ id, pw }: { id: number, pw: string }) => 
      apiClient.post(`/admin/users/${id}/reset-password`, null, { params: { new_password: pw } }),
    onSuccess: () => alert('비밀번호가 초기화되었습니다'),
  });

  const startEdit = (user: any) => {
    setEditingId(user.id);
    setEditForm({ ...user });
  };

  const handleResetPw = (id: number) => {
    const pw = prompt('새 비밀번호를 입력하세요 (6자 이상)');
    if (pw && pw.length >= 6) {
      resetPwMutation.mutate({ id, pw });
    } else if (pw) {
      alert('6자 이상 입력하세요');
    }
  };

  if (isLoading) return <div className="py-20 text-center">로딩 중...</div>;

  return (
    <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50/50">
              <TableHead className="w-40 font-black text-[11px] uppercase tracking-wider">이름/이메일</TableHead>
              <TableHead className="font-black text-[11px] uppercase tracking-wider">소속 정보</TableHead>
              <TableHead className="font-black text-[11px] uppercase tracking-wider">직급/직책</TableHead>
              <TableHead className="w-32 font-black text-[11px] uppercase tracking-wider">권한/상태</TableHead>
              <TableHead className="w-32 text-center font-black text-[11px] uppercase tracking-wider">작업</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users?.map((u: any) => (
              <TableRow key={u.id} className="hover:bg-gray-50/50 transition-colors">
                {editingId === u.id ? (
                  <>
                    <TableCell>
                      <input type="text" value={editForm.display_name} onChange={e => setEditForm({...editForm, display_name: e.target.value})} className="w-full border p-1 text-xs rounded mb-1" placeholder="이름" />
                      <div className="text-[10px] text-gray-400">{u.email}</div>
                    </TableCell>
                    <TableCell>
                       <input type="text" value={editForm.company || ''} onChange={e => setEditForm({...editForm, company: e.target.value})} className="w-full border p-1 text-xs rounded mb-1" placeholder="회사" />
                       <input type="text" value={editForm.department || ''} onChange={e => setEditForm({...editForm, department: e.target.value})} className="w-full border p-1 text-xs rounded" placeholder="부서" />
                    </TableCell>
                    <TableCell>
                       <input type="text" value={editForm.rank || ''} onChange={e => setEditForm({...editForm, rank: e.target.value})} className="w-full border p-1 text-xs rounded mb-1" placeholder="직급" />
                       <input type="text" value={editForm.position || ''} onChange={e => setEditForm({...editForm, position: e.target.value})} className="w-full border p-1 text-xs rounded" placeholder="직책" />
                    </TableCell>
                    <TableCell>
                      <select value={editForm.role} onChange={e => setEditForm({...editForm, role: e.target.value})} className="w-full border p-1 text-xs rounded mb-1">
                        <option value="viewer">viewer</option>
                        <option value="internal">internal</option>
                        <option value="manager">manager</option>
                        <option value="admin">admin</option>
                      </select>
                      <label className="flex items-center gap-1 text-[10px] font-bold text-gray-500">
                        <input type="checkbox" checked={editForm.is_active} onChange={e => setEditForm({...editForm, is_active: e.target.checked})} /> 활성
                      </label>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex gap-1 justify-center">
                        <Button size="sm" className="h-7 px-2" onClick={() => updateMutation.mutate({ id: u.id, data: editForm })} disabled={updateMutation.isPending}>
                          <Save size={14} />
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => setEditingId(null)}>
                          <X size={14} />
                        </Button>
                      </div>
                    </TableCell>
                  </>
                ) : (
                  <>
                    <TableCell>
                      <div className="font-bold text-gray-800">{u.display_name}</div>
                      <div className="text-[10px] text-gray-400 font-mono">{u.email}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs text-gray-600 font-medium">{u.company || '-'}</div>
                      <div className="text-[10px] text-gray-400">{u.department || '-'}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs text-gray-600">{u.rank || '-'}</div>
                      <div className="text-[10px] text-gray-400">{u.position || '-'}</div>
                    </TableCell>
                    <TableCell>
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-black uppercase mb-1 ${
                        u.role === 'admin' ? 'bg-red-100 text-red-700' : 
                        u.role === 'manager' ? 'bg-orange-100 text-orange-700' :
                        'bg-blue-100 text-blue-700'
                      }`}>
                        {u.role}
                      </span>
                      <div className={`text-[10px] font-bold ${u.is_active ? 'text-green-600' : 'text-gray-400'}`}>
                        {u.is_active ? '● Active' : '○ Inactive'}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex gap-1 justify-center">
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-gray-400 hover:text-blue-600" onClick={() => startEdit(u)}>
                          <Edit2 size={14} />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-gray-400 hover:text-orange-600" onClick={() => handleResetPw(u.id)}>
                          <Key size={14} />
                        </Button>
                      </div>
                    </TableCell>
                  </>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function UserCreateSection({ onSuccess }: { onSuccess: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    email: '', display_name: '', password: '', role: 'viewer',
    phone: '', company: '', department: '', rank: '', position: ''
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => apiClient.post('/admin/users', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      alert('사용자가 생성되었습니다');
      onSuccess();
    },
    onError: (e: any) => alert(e.response?.data?.detail || '오류 발생')
  });

  const fields = [
    { label: '이메일 (ID)', field: 'email', type: 'email', required: true },
    { label: '이름', field: 'display_name', required: true },
    { label: '비밀번호', field: 'password', type: 'password', required: true },
    { label: '전화번호', field: 'phone' },
    { label: '소속사', field: 'company' },
    { label: '부서', field: 'department' },
    { label: '직급', field: 'rank' },
    { label: '직책', field: 'position' },
  ];

  return (
    <div className="bg-white rounded-2xl shadow-sm border p-8 max-w-2xl">
      <h2 className="text-lg font-bold mb-6 flex items-center gap-2">
        <UserPlus size={20} className="text-blue-600" /> 신규 사용자 등록
      </h2>
      <div className="grid grid-cols-2 gap-6">
        {fields.map(f => (
          <div key={f.field} className={f.field === 'email' || f.field === 'password' ? 'col-span-2' : ''}>
            <label className="text-xs font-bold text-gray-500 uppercase tracking-tighter mb-1.5 block">
              {f.label} {f.required && <span className="text-red-500">*</span>}
            </label>
            <input
              type={f.type || 'text'}
              value={(form as any)[f.field]}
              onChange={e => setForm({...form, [f.field]: e.target.value})}
              className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
              placeholder={f.label}
            />
          </div>
        ))}
        <div className="col-span-2">
          <label className="text-xs font-bold text-gray-500 uppercase tracking-tighter mb-1.5 block">시스템 권한</label>
          <select 
            value={form.role} 
            onChange={e => setForm({...form, role: e.target.value})}
            className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="viewer">Viewer</option>
            <option value="internal">Internal</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>
      <Button 
        onClick={() => createMutation.mutate(form)} 
        className="w-full mt-8 h-12 text-lg font-bold rounded-xl"
        disabled={!form.email || !form.password || createMutation.isPending}
      >
        {createMutation.isPending ? '생성 중...' : '사용자 계정 생성'}
      </Button>
    </div>
  );
}

function AIConfigSection() {
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  const { data: aiConfig, isLoading } = useQuery({
    queryKey: ['admin-ai-config'],
    queryFn: async () => (await apiClient.get('/admin/ai-config')).data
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

  if (isLoading) return <div className="p-8 text-center">AI 설정 로딩 중...</div>;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="bg-white rounded-2xl shadow-sm border p-6">
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
          <Activity size={20} className="text-green-500" /> 현재 설정
        </h2>
        <div className="space-y-4">
          <ConfigItem label="AI 작동 모드" value={aiConfig?.ai_mode} highlight />
          {aiConfig?.ai_mode === 'internal' && <ConfigItem label="AI Service URL" value={aiConfig.ai_service_url} mono />}
          {aiConfig?.ai_mode === 'local' && <ConfigItem label="Ollama Model" value={aiConfig.local_llm_model} mono />}
          <ConfigItem label="Cloud LLM" value={aiConfig?.cloud_llm_model} mono />
          <ConfigItem label="API Key 설정" value={aiConfig?.cloud_api_key_set ? 'Yes' : 'No'} />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border p-6">
        <h2 className="text-lg font-bold mb-4">서비스 진단</h2>
        <p className="text-xs text-gray-500 mb-6 font-medium">현재 서버 구성에 따른 AI 엔진 연결 상태를 점검합니다.</p>
        
        <Button onClick={runTest} disabled={isTesting} variant="outline" className="w-full h-12 font-bold rounded-xl border-2">
          {isTesting ? '연결 확인 중...' : '서비스 연결 테스트'}
        </Button>

        {testResult && (
          <div className={`mt-6 p-4 rounded-xl border-2 ${testResult.success ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
            <div className="flex items-center gap-2 font-black text-sm mb-1 uppercase">
              {testResult.success ? '✓ Connection Success' : '✗ Connection Failed'}
            </div>
            <div className="text-xs font-medium">{testResult.message}</div>
          </div>
        )}
      </div>
    </div>
  );
}

function ConfigItem({ label, value, mono, highlight }: { label: string, value?: string, mono?: boolean, highlight?: boolean }) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
      <span className="text-xs font-bold text-gray-400 uppercase tracking-tighter">{label}</span>
      <span className={`text-sm font-semibold ${mono ? 'font-mono' : ''} ${highlight ? 'text-blue-600' : 'text-gray-700'}`}>
        {value || '-'}
      </span>
    </div>
  );
}
