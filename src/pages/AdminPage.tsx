import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/table';
import { Button } from '../../components/ui/button';
import { useAuthStore } from '../stores/auth';
import { User, UserPlus, Shield, Activity, Edit2, Key, Save, X, Phone, Building2, Briefcase, Users, MapPin } from 'lucide-react';
import React from 'react';

export default function AdminPage() {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'list' | 'create' | 'ai' | 'assign'>('list');
  
  if (user?.role !== 'admin') {
    return <div className="p-8 text-center text-red-600 font-bold">접근 권한 없음 (Admin Only)</div>;
  }

  return (
    <div className="space-y-6 pb-20">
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
        <TabButton active={activeTab === 'assign'} onClick={() => setActiveTab('assign')} icon={<Users size={16} />} label="담당 배정" />
        <TabButton active={activeTab === 'ai'} onClick={() => setActiveTab('ai')} icon={<Activity size={16} />} label="AI 설정 및 진단" />
      </div>

      <div className="mt-4">
        {activeTab === 'list' && <UserListSection />}
        {activeTab === 'create' && <UserCreateSection onSuccess={() => setActiveTab('list')} />}
        {activeTab === 'assign' && <AssignmentSection />}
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

  if (isLoading) return <div className="py-20 text-center text-gray-400">로딩 중...</div>;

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

// ─────────────────────────────────────────────
// 담당자 배정 섹션 (Task 20-D)
// ─────────────────────────────────────────────

type ResourceType = 'vendor' | 'line' | 'model';

const RESOURCE_TABS: { key: ResourceType; label: string; desc: string }[] = [
  { key: 'vendor', label: 'Vendor 배정',  desc: 'Expeditor 담당 협력사 지정' },
  { key: 'line',   label: '라인 배정',    desc: 'Feeder 담당 생산라인 지정' },
  { key: 'model',  label: '모델 배정',    desc: 'Planner 담당 모델 지정' },
];

function AssignmentSection() {
  const [resType, setResType] = useState<ResourceType>('vendor');
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const queryClient = useQueryClient();

  // ── 데이터 쿼리 ────────────────────────────────────────────────────

  const { data: users = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => (await apiClient.get('/admin/users')).data,
  });

  const { data: assignments = [], refetch: refetchAssignments } = useQuery({
    queryKey: ['assignments', resType, selectedUserId],
    queryFn: async () => {
      if (!selectedUserId) return [];
      const res = await apiClient.get(`/admin/assignments/user/${selectedUserId}`, {
        params: { resource_type: resType },
      });
      return res.data as { id: number; resource_key: string; resource_name: string }[];
    },
    enabled: !!selectedUserId,
  });

  // resource 목록 (vendor / line / model)
  const { data: resourceList = [] } = useQuery({
    queryKey: ['resource-list', resType],
    queryFn: async () => {
      if (resType === 'vendor') {
        const r = await apiClient.get('/admin/vendors');
        return r.data.filter((v: any) => v.is_active).map((v: any) => ({
          key: v.code, name: v.name,
        }));
      }
      if (resType === 'line') {
        const r = await apiClient.get('/admin/lines');
        return r.data.map((l: any) => ({ key: l.code, name: l.name }));
      }
      if (resType === 'model') {
        const r = await apiClient.get('/bom/models');
        return r.data.map((m: any) => ({
          key: m.model_number,
          name: m.description || m.model_number,
        }));
      }
      return [];
    },
  });

  const { data: allAssignments = [] } = useQuery({
    queryKey: ['assignments-all', resType],
    queryFn: async () => {
      const res = await apiClient.get('/admin/assignments', {
        params: { resource_type: resType },
      });
      return res.data as { user_id: number }[];
    },
  });

  const assignCountMap = allAssignments.reduce((acc: Record<number, number>, a) => {
    acc[a.user_id] = (acc[a.user_id] || 0) + 1;
    return acc;
  }, {});

  // ── Mutation ────────────────────────────────────────────────────────

  const addMutation = useMutation({
    mutationFn: async (resource_key: string) =>
      apiClient.post('/admin/assignments', {
        user_id: selectedUserId,
        resource_type: resType,
        resource_key,
      }),
    onSuccess: () => {
      refetchAssignments();
      queryClient.invalidateQueries({ queryKey: ['assignments-all', resType] });
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (assignmentId: number) =>
      apiClient.delete(`/admin/assignments/${assignmentId}`),
    onSuccess: () => {
      refetchAssignments();
      queryClient.invalidateQueries({ queryKey: ['assignments-all', resType] });
    },
  });

  // ── 리소스 검색 필터 ────────────────────────────────────────────────
  const assignedKeys = new Set(assignments.map(a => a.resource_key));

  const filteredResources = resourceList.filter(
    r =>
      !assignedKeys.has(r.key) &&
      (r.key.toLowerCase().includes(search.toLowerCase()) ||
        r.name.toLowerCase().includes(search.toLowerCase()))
  );

  const handleResTypeChange = (t: ResourceType) => {
    setResType(t);
    setSelectedUserId(null);
    setSearch('');
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-1 bg-white border rounded-xl p-1 w-fit shadow-sm">
        {RESOURCE_TABS.map(t => (
          <button
            key={t.key}
            onClick={() => handleResTypeChange(t.key)}
            className={`px-4 py-1.5 rounded-lg text-sm font-bold transition-all ${
              resType === t.key
                ? 'bg-indigo-600 text-white shadow'
                : 'text-gray-500 hover:bg-gray-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-gray-400 font-medium -mt-2 ml-1">
        {RESOURCE_TABS.find(t => t.key === resType)?.desc}
      </p>

      <div className="grid grid-cols-[280px_1fr] gap-4 min-h-[520px]">
        <div className="bg-white border rounded-2xl shadow-sm overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b bg-gray-50">
            <p className="text-[11px] font-black text-gray-400 uppercase tracking-wider">담당자 선택</p>
          </div>
          <div className="overflow-y-auto flex-1">
            {users.filter((u: any) => u.is_active).map((u: any) => {
              const cnt = assignCountMap[u.id] || 0;
              const isSelected = selectedUserId === u.id;
              return (
                <button
                  key={u.id}
                  onClick={() => { setSelectedUserId(u.id); setSearch(''); }}
                  className={`w-full flex items-center justify-between px-4 py-3 border-b text-left transition-colors ${
                    isSelected
                      ? 'bg-indigo-50 border-l-4 border-l-indigo-500'
                      : 'hover:bg-gray-50 border-l-4 border-l-transparent'
                  }`}
                >
                  <div>
                    <div className={`text-sm font-bold ${isSelected ? 'text-indigo-700' : 'text-gray-800'}`}>
                      {u.display_name}
                    </div>
                    <div className="text-[10px] text-gray-400 font-mono">{u.position || u.role}</div>
                  </div>
                  {cnt > 0 && (
                    <span className="text-[10px] font-black bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
                      {cnt}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white border rounded-2xl shadow-sm overflow-hidden flex flex-col">
          {!selectedUserId ? (
            <div className="flex-1 flex items-center justify-center text-gray-300 bg-gray-50/30">
              <div className="text-center">
                <MapPin size={40} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm font-medium">좌측에서 담당자를 선택하세요</p>
              </div>
            </div>
          ) : (
            <>
              <div className="px-5 py-4 border-b bg-white">
                <p className="text-[11px] font-black text-gray-400 uppercase tracking-wider mb-3">
                  현재 배정 ({assignments.length}건)
                </p>
                {assignments.length === 0 ? (
                  <p className="text-xs text-gray-300 italic">배정된 항목이 없습니다.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {assignments.map(a => (
                      <span
                        key={a.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 border border-indigo-200 rounded-lg text-xs font-bold text-indigo-700 group transition-all hover:border-indigo-300"
                      >
                        <span className="font-mono">{a.resource_key}</span>
                        {a.resource_name && (
                          <span className="text-indigo-400 font-normal">· {a.resource_name}</span>
                        )}
                        <button
                          onClick={() => removeMutation.mutate(a.id)}
                          disabled={removeMutation.isPending}
                          className="ml-1 text-indigo-300 hover:text-red-500 transition-colors leading-none font-black"
                          title="배정 삭제"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex-1 flex flex-col min-h-0 px-5 py-4 bg-gray-50/10">
                <p className="text-[11px] font-black text-gray-400 uppercase tracking-wider mb-2">
                  추가 배정 가능 목록
                </p>
                <div className="relative mb-3">
                   <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                   <input
                    type="text"
                    placeholder={
                      resType === 'vendor' ? 'Vendor Code 또는 업체명 검색...'
                      : resType === 'line' ? '라인 코드 또는 이름 검색...'
                      : '모델번호 또는 설명 검색...'
                    }
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
                  />
                </div>
                <div className="overflow-y-auto flex-1 border rounded-xl divide-y bg-white shadow-inner">
                  {filteredResources.length === 0 ? (
                    <div className="py-12 text-center text-xs text-gray-300">
                      {search ? '검색 결과가 없습니다' : '모든 리소스가 이미 배정되었습니다'}
                    </div>
                  ) : (
                    filteredResources.slice(0, 100).map(r => (
                      <button
                        key={r.key}
                        onClick={() => addMutation.mutate(r.key)}
                        disabled={addMutation.isPending}
                        className="w-full flex items-center justify-between px-4 py-3 hover:bg-indigo-50 text-left transition-colors group"
                      >
                        <div className="flex flex-col">
                          <span className="font-mono text-xs font-bold text-gray-700 group-hover:text-indigo-700">
                            {r.key}
                          </span>
                          {r.name && r.name !== r.key && (
                            <span className="text-[10px] text-gray-400 group-hover:text-indigo-400 truncate max-w-[400px]">
                              {r.name}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-indigo-500 opacity-0 group-hover:opacity-100 font-black uppercase tracking-tighter bg-indigo-50 px-2 py-1 rounded-md border border-indigo-100">
                          + Assign
                        </span>
                      </button>
                    ))
                  )}
                </div>
                {filteredResources.length > 100 && (
                  <p className="text-[10px] text-gray-400 text-right mt-2 font-medium">
                     더 많은 리소스가 있습니다. 검색어로 범위를 좁히세요.
                  </p>
                )}
              </div>
            </>
          )}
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

  if (isLoading) return <div className="p-8 text-center text-gray-400">AI 설정 로딩 중...</div>;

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

import { Search } from 'lucide-react';
