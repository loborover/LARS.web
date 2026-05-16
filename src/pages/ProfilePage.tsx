import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { User, Lock, Phone, Building2, Briefcase, BadgeCheck, Save, Key } from 'lucide-react';
import React from 'react';

export default function ProfilePage() {
  const queryClient = useQueryClient();
  const [passwordForm, setPasswordForm] = useState({ current_password: '', new_password: '', confirm: '' });
  const [pwError, setPwError] = useState('');
  const [form, setForm] = useState<any>({});

  const { data: profile, isLoading } = useQuery({
    queryKey: ['my-profile'],
    queryFn: async () => (await apiClient.get('/users/me')).data,
  });

  useEffect(() => {
    if (profile) {
      setForm({
        display_name: profile.display_name || '',
        phone: profile.phone || '',
        company: profile.company || '',
        department: profile.department || '',
        rank: profile.rank || '',
        position: profile.position || '',
      });
    }
  }, [profile]);

  const updateMutation = useMutation({
    mutationFn: async (data: any) => apiClient.put('/users/me', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-profile'] });
      alert('프로필이 저장되었습니다');
    },
    onError: (e: any) => alert(e.response?.data?.detail ?? '저장 중 오류가 발생했습니다'),
  });

  const passwordMutation = useMutation({
    mutationFn: async () => apiClient.put('/users/me/password', {
      current_password: passwordForm.current_password,
      new_password: passwordForm.new_password,
    }),
    onSuccess: () => {
      setPasswordForm({ current_password: '', new_password: '', confirm: '' });
      alert('비밀번호가 변경되었습니다');
    },
    onError: (e: any) => setPwError(e.response?.data?.detail ?? '비밀번호 변경 중 오류가 발생했습니다'),
  });

  const handlePasswordSubmit = () => {
    if (!passwordForm.current_password) {
      setPwError('현재 비밀번호를 입력하세요');
      return;
    }
    if (passwordForm.new_password !== passwordForm.confirm) {
      setPwError('새 비밀번호가 일치하지 않습니다');
      return;
    }
    if (passwordForm.new_password.length < 6) {
      setPwError('비밀번호는 6자 이상이어야 합니다');
      return;
    }
    setPwError('');
    passwordMutation.mutate();
  };

  if (isLoading) return (
    <div className="flex items-center justify-center py-20">
      <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div className="flex items-center gap-3 border-b pb-4">
        <div className="p-3 bg-blue-600 rounded-2xl shadow-lg shadow-blue-200">
          <User size={28} className="text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-gray-800 tracking-tight">MY PROFILE</h1>
          <p className="text-sm text-gray-500 font-medium">개인 정보 및 계정 보안 설정</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* 프로필 편집 카드 */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 bg-gray-50/50 border-b flex justify-between items-center">
              <h2 className="font-bold text-gray-700 flex items-center gap-2">
                <Building2 size={18} className="text-blue-500" />
                기본 정보 편집
              </h2>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Field label="이메일 계정" icon={<User size={14} />} value={profile?.email} readOnly />
                <Field label="시스템 권한" icon={<BadgeCheck size={14} />} value={profile?.role} readOnly />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-dashed">
                {[
                  { label: '이름 (Display Name)', field: 'display_name', icon: <User size={14} />, placeholder: '이름을 입력하세요' },
                  { label: '전화번호', field: 'phone', icon: <Phone size={14} />, placeholder: '010-0000-0000' },
                  { label: '소속 회사', field: 'company', icon: <Building2 size={14} />, placeholder: '소속 회사명' },
                  { label: '소속 부서', field: 'department', icon: <Building2 size={14} />, placeholder: '부서명' },
                  { label: '직급', field: 'rank', icon: <Briefcase size={14} />, placeholder: '대리 / 과장 / 차장 ...' },
                  { label: '직책', field: 'position', icon: <Briefcase size={14} />, placeholder: '팀장 / 파트장 ...' },
                ].map(({ label, field, icon, placeholder }) => (
                  <div key={field} className="space-y-1.5">
                    <label className="text-[11px] font-black text-gray-400 uppercase tracking-wider flex items-center gap-1.5 ml-1">
                      {icon} {label}
                    </label>
                    <input
                      type="text"
                      value={form[field] || ''}
                      onChange={e => setForm((prev: any) => ({ ...prev, [field]: e.target.value }))}
                      placeholder={placeholder}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all shadow-sm"
                    />
                  </div>
                ))}
              </div>

              <button
                onClick={() => updateMutation.mutate(form)}
                disabled={updateMutation.isPending}
                className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 shadow-lg shadow-blue-100 flex items-center justify-center gap-2 transition-all transform active:scale-[0.98]"
              >
                <Save size={18} />
                {updateMutation.isPending ? '저장 중...' : '변경 사항 저장'}
              </button>
            </div>
          </div>
        </div>

        {/* 비밀번호 변경 카드 */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 bg-gray-50/50 border-b">
              <h2 className="font-bold text-gray-700 flex items-center gap-2">
                <Lock size={18} className="text-orange-500" />
                보안 설정
              </h2>
            </div>
            
            <div className="p-6 space-y-5">
              <p className="text-xs text-gray-500 font-medium leading-relaxed">
                정기적인 비밀번호 변경은 계정 보안에 도움이 됩니다. 6자 이상의 영문/숫자 조합을 권장합니다.
              </p>
              
              {[
                { label: '현재 비밀번호', field: 'current_password', placeholder: '현재 비밀번호' },
                { label: '새 비밀번호', field: 'new_password', placeholder: '6자 이상 입력' },
                { label: '새 비밀번호 확인', field: 'confirm', placeholder: '동일하게 재입력' },
              ].map(({ label, field, placeholder }) => (
                <div key={field} className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-wider block ml-1">{label}</label>
                  <input
                    type="password"
                    value={(passwordForm as any)[field]}
                    onChange={e => setPasswordForm(prev => ({ ...prev, [field]: e.target.value }))}
                    placeholder={placeholder}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                  />
                </div>
              ))}
              
              {pwError && (
                <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-xs text-red-600 font-bold animate-in slide-in-from-top-1">
                  ⚠ {pwError}
                </div>
              )}
              
              <button
                onClick={handlePasswordSubmit}
                disabled={passwordMutation.isPending}
                className="w-full py-3 bg-gray-800 text-white rounded-xl font-bold hover:bg-gray-900 disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-gray-100 transition-all transform active:scale-[0.98]"
              >
                <Key size={18} />
                {passwordMutation.isPending ? '처리 중...' : '비밀번호 변경'}
              </button>
            </div>
          </div>
          
          <div className="p-6 bg-blue-50 rounded-2xl border border-blue-100">
             <h3 className="font-bold text-blue-800 text-sm mb-1">도움이 필요하신가요?</h3>
             <p className="text-xs text-blue-600 leading-normal">
               권한 변경이나 계정 삭제는 관리자(Admin)에게 문의하시기 바랍니다.
             </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// 읽기 전용 필드 컴포넌트
function Field({ label, icon, value, readOnly }: { label: string; icon: React.ReactNode; value?: string; readOnly?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-black text-gray-400 uppercase tracking-wider flex items-center gap-1.5 ml-1">
        {icon} {label}
      </label>
      <div className="px-4 py-2.5 bg-gray-100/80 border border-gray-200 rounded-xl text-sm text-gray-500 font-medium cursor-not-allowed">
        {value || '-'}
      </div>
    </div>
  );
}
