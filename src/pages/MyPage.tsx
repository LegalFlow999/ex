import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { updateUserProfile, changePassword, fetchSettings, updateSettings, fetchSingleUserActivityStats } from '../services/api';
import { User, AppSettings, UserActivityStats } from '../types';
import { 
  User as UserIcon, Camera, Save, Lock, Mail, HardDrive, 
  Shield, CheckCircle, Upload, Building2, RefreshCw, BarChart2,
  Users, PenTool, TrendingUp, DollarSign, PhoneCall, Clock, Calendar
} from 'lucide-react';
import { formatKoreanCurrency, formatNumber } from '../utils';

const StatCard = ({ icon, label, value, subValue, colorClass }: { icon: React.ElementType, label: string, value: string, subValue?: string, colorClass: { bg: string, text: string } }) => (
  <div className="bg-slate-950 p-6 rounded-xl border border-slate-800">
    <div className="flex items-center gap-3 mb-2">
      <div className={`p-2 rounded-lg ${colorClass.bg}`}>
        {React.createElement(icon, { size: 20, className: colorClass.text })}
      </div>
      <p className="text-sm font-bold text-slate-400 uppercase">{label}</p>
    </div>
    <p className="text-3xl font-bold text-white">{value}</p>
    {subValue && <p className="text-xs text-slate-500 mt-1">{subValue}</p>}
  </div>
);


const MyPage: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'performance' | 'admin'>('profile');
  
  // Profile State
  const [profileData, setProfileData] = useState({
    name: '',
    googleDriveAccount: '',
    profileImage: ''
  });
  
  // Security State
  const [passData, setPassData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // Performance State
  const [activityStats, setActivityStats] = useState<UserActivityStats | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>(''); // '' means All Time

  // Admin Settings State (Company Logo)
  const [adminSettings, setAdminSettings] = useState<AppSettings | null>(null);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name,
        googleDriveAccount: user.googleDriveAccount || '',
        profileImage: user.profileImage || ''
      });
    }
  }, [user]);

  // Load Admin Settings
  useEffect(() => {
    if (activeTab === 'admin' && isAdmin) {
      loadAdminSettings();
    }
  }, [activeTab, isAdmin]);

  // Load Performance Stats
  useEffect(() => {
    if (activeTab === 'performance' && user) {
        loadStats();
    }
  }, [activeTab, user, selectedMonth]);

  const loadStats = async () => {
    if (!user) return;
    setLoading(true);
    try {
        const stats = await fetchSingleUserActivityStats(user.id, selectedMonth);
        setActivityStats(stats);
    } catch (e) {
        console.error("Failed to load activity stats", e);
    } finally {
        setLoading(false);
    }
  };

  const loadAdminSettings = async () => {
    const data = await fetchSettings();
    setAdminSettings(data);
  };

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  // --- Profile Handlers ---

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileData(prev => ({ ...prev, profileImage: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    try {
      await updateUserProfile(user.id, {
        name: profileData.name,
        googleDriveAccount: profileData.googleDriveAccount,
        profileImage: profileData.profileImage
      });
      showMessage('success', '프로필이 업데이트되었습니다. (변경사항 반영을 위해 새로고침을 권장합니다)');
    } catch (e) {
      showMessage('error', '프로필 업데이트 실패');
    } finally {
      setLoading(false);
    }
  };

  // --- Security Handlers ---

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (passData.newPassword !== passData.confirmPassword) {
      showMessage('error', '새 비밀번호가 일치하지 않습니다.');
      return;
    }
    setLoading(true);
    try {
      await changePassword(user.id, passData.currentPassword, passData.newPassword);
      showMessage('success', '비밀번호가 변경되었습니다.');
      setPassData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (e) {
      showMessage('error', '비밀번호 변경 실패 (현재 비밀번호를 확인해주세요)');
    } finally {
      setLoading(false);
    }
  };

  // --- Admin Handlers ---

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && adminSettings) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAdminSettings({ ...adminSettings, companyLogo: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAdminSettingsSave = async () => {
    if (!adminSettings) return;
    setLoading(true);
    try {
      await updateSettings(adminSettings);
      showMessage('success', '회사 설정이 저장되었습니다. (새로고침 후 반영됩니다)');
    } catch (e) {
      showMessage('error', '설정 저장 실패');
    } finally {
      setLoading(false);
    }
  };

  const generateMonthOptions = () => {
    const options = [];
    const today = new Date();
    for (let i = 0; i < 12; i++) {
        const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        options.push(value);
    }
    return options;
  };

  const renderPerformanceTab = () => (
    <div className="bg-slate-900 p-8 rounded-2xl border border-slate-800 shadow-xl">
        <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <BarChart2 className="text-blue-500" size={20} /> 나의 실적 요약
            </h3>
            
            <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-600 transition-colors">
                    <Calendar size={16} className="text-slate-400" />
                    <select 
                        value={selectedMonth} 
                        onChange={(e) => setSelectedMonth(e.target.value)}
                        className="bg-transparent text-sm text-slate-300 outline-none focus:ring-0 border-none cursor-pointer min-w-[120px]"
                    >
                        <option value="">전체 누적 (All Time)</option>
                        {generateMonthOptions().map(month => (
                            <option key={month} value={month}>{month}</option>
                        ))}
                    </select>
                </div>
                <button 
                    onClick={loadStats} 
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition-colors border border-slate-700"
                    title="새로고침"
                >
                    <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                </button>
            </div>
        </div>

        {loading ? (
            <div className="text-center py-12 text-slate-500">
                <RefreshCw className="animate-spin mx-auto mb-2" />
                <p>데이터 불러오는 중...</p>
            </div>
        ) : activityStats ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
                <StatCard icon={Users} label="DB 배정" value={`${formatNumber(activityStats.assignedLeads)}건`} colorClass={{ bg: 'bg-blue-900/30', text: 'text-blue-400' }} />
                <StatCard icon={BarChart2} label="상담 진행" value={`${formatNumber(activityStats.consultations)}건`} colorClass={{ bg: 'bg-indigo-900/30', text: 'text-indigo-400' }} />
                <StatCard icon={PenTool} label="계약 완료" value={`${formatNumber(activityStats.contracts)}건`} colorClass={{ bg: 'bg-emerald-900/30', text: 'text-emerald-400' }} />
                
                <StatCard 
                    icon={TrendingUp} 
                    label="상담 전환율" 
                    value={`${activityStats.conversionRate.toFixed(1)}%`} 
                    subValue={`(${activityStats.consultations}/${activityStats.assignedLeads})`} 
                    colorClass={{ bg: 'bg-teal-900/30', text: 'text-teal-400' }} 
                />
                <StatCard 
                    icon={TrendingUp} 
                    label="계약 전환율" 
                    value={`${activityStats.contractRate.toFixed(1)}%`}
                    subValue={`(${activityStats.contracts}/${activityStats.consultations})`} 
                    colorClass={{ bg: 'bg-green-900/30', text: 'text-green-400' }} 
                />
                 <StatCard 
                    icon={DollarSign} 
                    label="총 수임 약정액" 
                    value={formatKoreanCurrency(activityStats.totalFeeContracted)} 
                    colorClass={{ bg: 'bg-orange-900/30', text: 'text-orange-400' }} 
                />
                <StatCard 
                    icon={DollarSign} 
                    label="총 입금액" 
                    value={formatKoreanCurrency(activityStats.totalFeeCollected)}
                    colorClass={{ bg: 'bg-yellow-900/30', text: 'text-yellow-400' }} 
                />
                <StatCard 
                    icon={PhoneCall} 
                    label="총 통화 건수" 
                    value={`${formatNumber(activityStats.callStats.totalCalls)}건`} 
                    colorClass={{ bg: 'bg-purple-900/30', text: 'text-purple-400' }} 
                />
                <StatCard 
                    icon={Clock} 
                    label="총 통화 시간" 
                    value={`${Math.round(activityStats.callStats.totalDurationMinutes)}분`} 
                    colorClass={{ bg: 'bg-pink-900/30', text: 'text-pink-400' }} 
                />
            </div>
        ) : (
            <div className="text-center py-12 text-slate-500">실적 데이터를 불러올 수 없습니다.</div>
        )}
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <h1 className="text-3xl font-bold text-white mb-8 flex items-center gap-3">
        <UserIcon className="text-blue-500" size={32} /> 마이 페이지
      </h1>

      <div className="flex gap-2 mb-8 bg-slate-900 p-1.5 rounded-xl border border-slate-800 w-fit">
        <button
          onClick={() => setActiveTab('profile')}
          className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'profile' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
        >
          <UserIcon size={18} /> 프로필 관리
        </button>
        <button
          onClick={() => setActiveTab('security')}
          className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'security' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
        >
          <Lock size={18} /> 보안 설정
        </button>
         <button
          onClick={() => setActiveTab('performance')}
          className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'performance' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
        >
          <BarChart2 size={18} /> 나의 실적
        </button>
        {isAdmin && (
          <button
            onClick={() => setActiveTab('admin')}
            className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'admin' ? 'bg-purple-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <Building2 size={18} /> 회사 설정
          </button>
        )}
      </div>

      {message && (
        <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 ${message.type === 'success' ? 'bg-emerald-900/30 border border-emerald-800 text-emerald-300' : 'bg-red-900/30 border border-red-800 text-red-300'}`}>
          {message.type === 'success' ? <CheckCircle size={20} /> : <Shield size={20} />}
          {message.text}
        </div>
      )}

      {/* --- Profile Tab --- */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Profile Card */}
          <div className="bg-slate-900 p-8 rounded-2xl border border-slate-800 shadow-xl flex flex-col items-center text-center">
            <div className="relative group mb-6">
              <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-slate-800 bg-slate-700 shadow-inner">
                {profileData.profileImage ? (
                  <img src={profileData.profileImage} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500">
                    <UserIcon size={48} />
                  </div>
                )}
              </div>
              <label className="absolute bottom-0 right-0 p-2 bg-blue-600 rounded-full cursor-pointer hover:bg-blue-700 transition-colors shadow-lg border border-slate-900 group-hover:scale-110">
                <Camera size={16} className="text-white" />
                <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              </label>
            </div>
            
            <h2 className="text-xl font-bold text-white mb-1">{user?.name}</h2>
            <p className="text-slate-400 text-sm mb-4">{user?.email}</p>
            
            <div className={`px-3 py-1 rounded-full text-xs font-bold border ${isAdmin ? 'bg-purple-900/50 text-purple-300 border-purple-800' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>
              {isAdmin ? '관리자 (Admin)' : '일반 사용자 (User)'}
            </div>
          </div>

          {/* Edit Form */}
          <div className="md:col-span-2 bg-slate-900 p-8 rounded-2xl border border-slate-800 shadow-xl">
            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
              <RefreshCw className="text-blue-500" size={20} /> 기본 정보 수정
            </h3>
            <form onSubmit={handleProfileUpdate} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">이름</label>
                <div className="relative">
                  <UserIcon size={18} className="absolute left-3 top-3.5 text-slate-500" />
                  <input 
                    type="text" 
                    className="w-full pl-10 p-3 bg-slate-950 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    value={profileData.name}
                    onChange={e => setProfileData({...profileData, name: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Google Drive 계정 (통화내역 연동용)</label>
                <div className="relative">
                  <HardDrive size={18} className="absolute left-3 top-3.5 text-slate-500" />
                  <input 
                    type="text" 
                    className="w-full pl-10 p-3 bg-slate-950 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-blue-500 outline-none placeholder-slate-600"
                    placeholder="example@gmail.com"
                    value={profileData.googleDriveAccount}
                    onChange={e => setProfileData({...profileData, googleDriveAccount: e.target.value})}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  * 통화 녹음 파일 자동 업로드를 위한 구글 계정 또는 공유 드라이브 링크를 입력하세요.
                </p>
              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end">
                <button 
                  type="submit" 
                  disabled={loading}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg transition-all flex items-center gap-2"
                >
                  {loading ? '저장 중...' : <><Save size={18} /> 변경사항 저장</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- Performance Tab --- */}
      {activeTab === 'performance' && renderPerformanceTab()}

      {/* --- Security Tab --- */}
      {activeTab === 'security' && (
        <div className="max-w-2xl mx-auto bg-slate-900 p-8 rounded-2xl border border-slate-800 shadow-xl">
          <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
            <Shield className="text-emerald-500" size={20} /> 비밀번호 변경
          </h3>
          <form onSubmit={handlePasswordChange} className="space-y-6">
             <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">현재 비밀번호</label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3 top-3.5 text-slate-500" />
                  <input 
                    type="password" 
                    required
                    className="w-full pl-10 p-3 bg-slate-950 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    value={passData.currentPassword}
                    onChange={e => setPassData({...passData, currentPassword: e.target.value})}
                  />
                </div>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-2">새 비밀번호</label>
                  <div className="relative">
                    <Lock size={18} className="absolute left-3 top-3.5 text-slate-500" />
                    <input 
                      type="password" 
                      required
                      className="w-full pl-10 p-3 bg-slate-950 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-blue-500 outline-none"
                      value={passData.newPassword}
                      onChange={e => setPassData({...passData, newPassword: e.target.value})}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-2">새 비밀번호 확인</label>
                  <div className="relative">
                    <Lock size={18} className="absolute left-3 top-3.5 text-slate-500" />
                    <input 
                      type="password" 
                      required
                      className="w-full pl-10 p-3 bg-slate-950 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-blue-500 outline-none"
                      value={passData.confirmPassword}
                      onChange={e => setPassData({...passData, confirmPassword: e.target.value})}
                    />
                  </div>
                </div>
             </div>

             <div className="pt-4 border-t border-slate-800 flex justify-end">
                <button 
                  type="submit" 
                  disabled={loading}
                  className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg transition-all flex items-center gap-2"
                >
                  {loading ? '처리 중...' : <><CheckCircle size={18} /> 비밀번호 변경</>}
                </button>
             </div>
          </form>

          <div className="mt-8 p-4 bg-slate-950/50 rounded-xl border border-slate-800">
             <div className="flex items-start gap-3">
               <div className="p-2 bg-slate-800 rounded-lg text-slate-400">
                 <Mail size={20} />
               </div>
               <div>
                 <p className="font-bold text-white text-sm">아이디(이메일) 변경 불가</p>
                 <p className="text-xs text-slate-500 mt-1">
                   계정 이메일({user?.email})은 고유 식별자로 사용되므로 직접 변경할 수 없습니다. 
                   변경이 필요한 경우 관리자에게 문의하세요.
                 </p>
               </div>
             </div>
          </div>
        </div>
      )}

      {/* --- Admin Tab --- */}
      {activeTab === 'admin' && isAdmin && (
        <div className="max-w-2xl mx-auto bg-slate-900 p-8 rounded-2xl border border-slate-800 shadow-xl">
           <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
            <Building2 className="text-purple-500" size={20} /> 회사 정보 설정
           </h3>

           <div className="space-y-6">
             <div className="bg-slate-950 p-6 rounded-xl border border-slate-800 flex flex-col items-center">
                <p className="text-sm font-bold text-slate-400 mb-4 self-start">회사 로고 (대시보드 상단 표시)</p>
                
                <div className="w-full h-32 bg-slate-900 border-2 border-dashed border-slate-700 rounded-xl flex items-center justify-center relative overflow-hidden group">
                   {adminSettings?.companyLogo ? (
                     <img src={adminSettings.companyLogo} alt="Company Logo" className="h-full object-contain" />
                   ) : (
                     <div className="text-center text-slate-500">
                       <Upload className="mx-auto mb-2 opacity-50" />
                       <span className="text-xs">로고 이미지 업로드</span>
                     </div>
                   )}
                   <input 
                     type="file" 
                     accept="image/*" 
                     onChange={handleLogoUpload}
                     className="absolute inset-0 opacity-0 cursor-pointer"
                   />
                   <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                      <span className="text-white text-sm font-bold">이미지 변경</span>
                   </div>
                </div>
                <p className="text-xs text-slate-500 mt-2 self-start">* 권장 사이즈: 200x50px, 투명 배경 PNG</p>
             </div>

             <div className="pt-4 border-t border-slate-800 flex justify-end">
                <button 
                  onClick={handleAdminSettingsSave}
                  disabled={loading}
                  className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-lg transition-all flex items-center gap-2"
                >
                  {loading ? '저장 중...' : <><Save size={18} /> 회사 설정 저장</>}
                </button>
             </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default MyPage;