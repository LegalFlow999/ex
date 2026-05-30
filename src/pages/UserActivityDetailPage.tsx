import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { fetchUserActivityDetail } from '../services/api';
import { UserActivityDetail } from '../types';
import { 
  ArrowLeft, RefreshCw, BarChart2, Users, PenTool, TrendingUp, DollarSign, 
  PhoneCall, Clock, Calendar, Briefcase, FileText, CreditCard, Loader2 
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

type TabId = 'assignedLeads' | 'consultations' | 'contracts' | 'feeData' | 'callLogs';

const UserActivityDetailPage: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<UserActivityDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('');
  const [activeTab, setActiveTab] = useState<TabId>('assignedLeads');

  useEffect(() => {
    if (userId) {
      loadData();
    }
  }, [userId, selectedPeriod]);

  const loadData = async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const result = await fetchUserActivityDetail(userId, selectedPeriod);
      setData(result);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };
  
  const generatePeriodOptions = () => {
    const options: {label: string, value: string, group: string}[] = [{label: '전체 누적', value: '', group: 'Overall'}];
    const today = new Date();
    for (let i = 0; i < 3; i++) {
        const year = today.getFullYear() - i;
        options.push({label: `${year}년`, value: String(year), group: 'By Year'});
    }
    for (let i = 0; i < 12; i++) {
        const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        options.push({label: value, value: value, group: 'By Month'});
    }
    return options;
  };

  const tabs: { id: TabId; label: string; icon: React.ElementType }[] = [
    { id: 'assignedLeads', label: '배정된 DB', icon: Briefcase },
    { id: 'consultations', label: '상담 내역', icon: FileText },
    { id: 'contracts', label: '계약 내역', icon: PenTool },
    { id: 'feeData', label: '수임료 현황', icon: CreditCard },
    { id: 'callLogs', label: '통화 기록', icon: PhoneCall },
  ];

  if (loading && !data) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="animate-spin text-blue-500" size={32} />
      </div>
    );
  }

  if (!data) {
    return <div className="text-center text-slate-500 py-12">사용자 활동 데이터를 찾을 수 없습니다.</div>;
  }
  
  const stats = data.stats;

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-800 rounded-full transition-colors self-start">
            <ArrowLeft size={20} className="text-slate-400" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-white">{data.user.name}님의 활동 상세</h1>
            <p className="text-slate-400 mt-1">{data.user.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-end">
          <div className="flex items-center gap-2 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-700">
            <Calendar size={16} className="text-slate-400" />
            <select 
                value={selectedPeriod} 
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="bg-transparent text-sm text-slate-300 outline-none focus:ring-0 border-none cursor-pointer"
            >
                <option value="">전체 누적</option>
                <optgroup label="연도별">{generatePeriodOptions().filter(o => o.group === 'By Year').map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</optgroup>
                <optgroup label="월별">{generatePeriodOptions().filter(o => o.group === 'By Month').map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</optgroup>
            </select>
          </div>
          <button onClick={loadData} className="p-2.5 bg-slate-800 hover:bg-slate-700 rounded-lg" disabled={loading}>
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
        <StatCard icon={Users} label="DB 배정" value={`${formatNumber(stats.assignedLeads)}`} colorClass={{ bg: 'bg-blue-900/30', text: 'text-blue-400' }} />
        <StatCard icon={TrendingUp} label="상담 전환율" value={`${stats.conversionRate.toFixed(1)}%`} colorClass={{ bg: 'bg-teal-900/30', text: 'text-teal-400' }} />
        <StatCard icon={TrendingUp} label="계약 전환율" value={`${stats.contractRate.toFixed(1)}%`} colorClass={{ bg: 'bg-green-900/30', text: 'text-green-400' }} />
        <StatCard icon={PhoneCall} label="총 통화" value={`${formatNumber(stats.callStats.totalCalls)}`} colorClass={{ bg: 'bg-purple-900/30', text: 'text-purple-400' }} />
        <StatCard icon={DollarSign} label="총 약정액" value={formatKoreanCurrency(stats.totalFeeContracted)} colorClass={{ bg: 'bg-orange-900/30', text: 'text-orange-400' }} />
      </div>

      <div className="bg-slate-900 p-2 rounded-xl border border-slate-800 flex items-center gap-2 overflow-x-auto">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-all ${activeTab === tab.id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'}`}>
            <tab.icon size={16} /> {tab.label} ({data[tab.id]?.length || 0})
          </button>
        ))}
      </div>

      <div className="bg-slate-900 rounded-xl border border-slate-800 p-6 min-h-[400px]">
        {activeTab === 'assignedLeads' && (
           <table className="w-full text-sm">
            <thead className="text-slate-400"><tr><th className="py-2 px-4 text-left">고객명</th><th className="py-2 px-4 text-left">연락처</th><th className="py-2 px-4 text-left">유입일</th></tr></thead>
            <tbody>{data.assignedLeads.map(l => <tr key={l.id} className="border-b border-slate-800 hover:bg-slate-800/50"><td className="py-3 px-4 text-white">{l.clientName}</td><td className="py-3 px-4">{l.phone}</td><td className="py-3 px-4">{new Date(l.createdAt).toLocaleDateString()}</td></tr>)}</tbody>
          </table>
        )}
        {activeTab === 'consultations' && (
          <table className="w-full text-sm">
            <thead className="text-slate-400"><tr><th className="py-2 px-4 text-left">고객명</th><th className="py-2 px-4 text-left">상담일</th><th className="py-2 px-4 text-left">상태</th><th className="py-2 px-4 text-left"></th></tr></thead>
            <tbody>{data.consultations.map(c => <tr key={c.id} className="border-b border-slate-800 hover:bg-slate-800/50"><td className="py-3 px-4 text-white">{c.clientName}</td><td className="py-3 px-4">{c.consultDate}</td><td className="py-3 px-4">{c.status}</td><td className="py-3 px-4 text-right"><Link to={`/case/${c.caseId}`} className="text-blue-400 text-xs">상세보기</Link></td></tr>)}</tbody>
          </table>
        )}
        {activeTab === 'contracts' && (
          <table className="w-full text-sm">
            <thead className="text-slate-400"><tr><th className="py-2 px-4 text-left">고객명</th><th className="py-2 px-4 text-left">계약일</th><th className="py-2 px-4 text-left">상태</th><th className="py-2 px-4 text-right"></th></tr></thead>
            <tbody>{data.contracts.map(c => <tr key={c.id} className="border-b border-slate-800 hover:bg-slate-800/50"><td className="py-3 px-4 text-white">{c.clientInfo.name}</td><td className="py-3 px-4">{c.contractDate}</td><td className="py-3 px-4">{c.status}</td><td className="py-3 px-4 text-right"><Link to={`/case/${c.caseId}/contract`} className="text-blue-400 text-xs">문서보기</Link></td></tr>)}</tbody>
          </table>
        )}
        {activeTab === 'feeData' && (
          <div className="space-y-4">
            {data.feeData.map(f => (<div key={f.caseId} className="bg-slate-950 p-4 rounded-lg border border-slate-800"><p className="font-bold text-white">{f.clientName}</p><p className="text-xs text-slate-500">{f.caseId}</p><div className="text-sm mt-2">총액: {formatKoreanCurrency(f.totalFee)} | 잔액: <span className="text-red-400">{formatKoreanCurrency(f.remainingAmount)}</span></div></div>))}
          </div>
        )}
        {activeTab === 'callLogs' && (
          <div className="space-y-4">
            {data.callLogs.map(c => (<div key={c.CallID} className="bg-slate-950 p-4 rounded-lg border border-slate-800"><p className="font-bold text-white">{c.PhoneNumber}</p><p className="text-xs text-slate-500">{new Date(c.UploadTime).toLocaleString()}</p><p className="text-sm mt-2 whitespace-pre-wrap">{c.Summary || '요약 없음'}</p></div>))}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserActivityDetailPage;
