import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { fetchUserActivityStats } from '../services/api';
import { UserActivityStats } from '../types';
import { BarChart2, TrendingUp, DollarSign, Users, Activity, PenTool, RefreshCw, Calendar, Search, ArrowUp, ArrowDown, PhoneCall, Clock } from 'lucide-react';
import { formatKoreanCurrency, formatNumber } from '../utils';

type SortKey = keyof Omit<UserActivityStats, 'callStats' | 'userId' | 'userName' | 'lastActive'> | 'userName' | 'callStats.totalCalls' | 'callStats.totalDurationMinutes';

const AdminActivityPage: React.FC = () => {
  const [stats, setStats] = useState<UserActivityStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<string>(''); // '' for All Time
  const [searchQuery, setSearchQuery] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: 'ascending' | 'descending' } | null>({ key: 'assignedLeads', direction: 'descending' });

  useEffect(() => {
    loadStats();
  }, [selectedPeriod]);

  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await fetchUserActivityStats(selectedPeriod);
      setStats(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const generatePeriodOptions = () => {
    const options: {label: string, value: string, group: string}[] = [{label: '전체 누적', value: '', group: 'Overall'}];
    const today = new Date();
    
    // Add years
    for (let i = 0; i < 3; i++) {
        const year = today.getFullYear() - i;
        options.push({label: `${year}년`, value: String(year), group: 'By Year'});
    }
    
    // Add months
    for (let i = 0; i < 12; i++) {
        const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        options.push({label: value, value: value, group: 'By Month'});
    }
    return options;
  };

  const getNestedValue = (obj: any, path: string) => {
    return path.split('.').reduce((o, k) => (o || {})[k], obj);
  };

  const requestSort = (key: SortKey) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };
  
  const sortedAndFilteredStats = useMemo(() => {
    let sortableItems = [...stats];
    
    if (searchQuery) {
      sortableItems = sortableItems.filter(item =>
        item.userName.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        const aValue = getNestedValue(a, sortConfig.key);
        const bValue = getNestedValue(b, sortConfig.key);

        if (aValue === undefined || aValue === null) return 1;
        if (bValue === undefined || bValue === null) return -1;

        if (aValue < bValue) return sortConfig.direction === 'ascending' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'ascending' ? 1 : -1;
        return 0;
      });
    }
    return sortableItems;
  }, [stats, searchQuery, sortConfig]);

  const totalLeads = stats.reduce((acc, curr) => acc + curr.assignedLeads, 0);
  const totalConsults = stats.reduce((acc, curr) => acc + curr.consultations, 0);
  const totalContracts = stats.reduce((acc, curr) => acc + curr.contracts, 0);
  const totalRevenue = stats.reduce((acc, curr) => acc + curr.totalFeeContracted, 0);
  const totalCalls = stats.reduce((acc, curr) => acc + curr.callStats.totalCalls, 0);
  const totalCallDuration = stats.reduce((acc, curr) => acc + curr.callStats.totalDurationMinutes, 0);
  const avgConversion = totalLeads > 0 ? (totalConsults / totalLeads) * 100 : 0;
  const avgContractRate = totalConsults > 0 ? (totalContracts / totalConsults) * 100 : 0;
  
  const SortableHeader = ({ label, sortKey }: { label: string, sortKey: SortKey }) => {
    const isSorted = sortConfig?.key === sortKey;
    const directionIcon = isSorted ? (sortConfig.direction === 'ascending' ? <ArrowUp size={14} /> : <ArrowDown size={14} />) : null;
    return (
        <th className="px-4 py-3 cursor-pointer hover:bg-slate-800/50" onClick={() => requestSort(sortKey)}>
            <div className="flex items-center gap-1">
                <span>{label}</span>
                {directionIcon}
            </div>
        </th>
    );
  };


  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Activity className="text-blue-500" size={32} /> 활동 모니터링 (Admin)
          </h1>
          <p className="text-slate-400 mt-1">사용자별 영업 성과 및 상담 활동을 분석합니다.</p>
        </div>
        <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-600 transition-colors">
                <Calendar size={16} className="text-slate-400" />
                <select 
                    value={selectedPeriod} 
                    onChange={(e) => setSelectedPeriod(e.target.value)}
                    className="bg-transparent text-sm text-slate-300 outline-none focus:ring-0 border-none cursor-pointer min-w-[120px]"
                >
                    <option value="">전체 누적</option>
                    <optgroup label="연도별">
                        {generatePeriodOptions().filter(o => o.group === 'By Year').map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </optgroup>
                    <optgroup label="월별">
                        {generatePeriodOptions().filter(o => o.group === 'By Month').map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </optgroup>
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

      {/* KPI Dashboard */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-6">
        <div className="bg-slate-900 p-4 sm:p-6 rounded-xl border border-slate-800 shadow-sm"><div className="flex justify-between items-start mb-2"><div className="p-2 bg-blue-900/20 rounded-lg text-blue-400"><Users size={20} /></div></div><p className="text-xs text-slate-400 uppercase font-bold">총 DB 배정</p><p className="text-xl sm:text-2xl font-bold text-white mt-1">{totalLeads}건</p></div>
        <div className="bg-slate-900 p-4 sm:p-6 rounded-xl border border-slate-800 shadow-sm"><div className="flex justify-between items-start mb-2"><div className="p-2 bg-emerald-900/20 rounded-lg text-emerald-400"><TrendingUp size={20} /></div></div><p className="text-xs text-slate-400 uppercase font-bold">상담 전환율</p><p className="text-xl sm:text-2xl font-bold text-white mt-1">{avgConversion.toFixed(1)}%</p></div>
        <div className="bg-slate-900 p-4 sm:p-6 rounded-xl border border-slate-800 shadow-sm"><div className="flex justify-between items-start mb-2"><div className="p-2 bg-green-900/20 rounded-lg text-green-400"><PenTool size={20} /></div></div><p className="text-xs text-slate-400 uppercase font-bold">계약 전환율</p><p className="text-xl sm:text-2xl font-bold text-white mt-1">{avgContractRate.toFixed(1)}%</p></div>
        <div className="bg-slate-900 p-4 sm:p-6 rounded-xl border border-slate-800 shadow-sm"><div className="flex justify-between items-start mb-2"><div className="p-2 bg-orange-900/20 rounded-lg text-orange-400"><DollarSign size={20} /></div></div><p className="text-xs text-slate-400 uppercase font-bold">총 수임액</p><p className="text-xl sm:text-2xl font-bold text-white mt-1">{formatKoreanCurrency(totalRevenue)}</p></div>
        <div className="bg-slate-900 p-4 sm:p-6 rounded-xl border border-slate-800 shadow-sm"><div className="flex justify-between items-start mb-2"><div className="p-2 bg-purple-900/20 rounded-lg text-purple-400"><PhoneCall size={20} /></div></div><p className="text-xs text-slate-400 uppercase font-bold">총 통화 건수</p><p className="text-xl sm:text-2xl font-bold text-white mt-1">{formatNumber(totalCalls)}건</p></div>
        <div className="bg-slate-900 p-4 sm:p-6 rounded-xl border border-slate-800 shadow-sm"><div className="flex justify-between items-start mb-2"><div className="p-2 bg-pink-900/20 rounded-lg text-pink-400"><Clock size={20} /></div></div><p className="text-xs text-slate-400 uppercase font-bold">총 통화 시간</p><p className="text-xl sm:text-2xl font-bold text-white mt-1">{formatNumber(Math.round(totalCallDuration))}분</p></div>
      </div>

      <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-lg overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex justify-between items-center">
             <h3 className="font-bold text-white text-lg flex items-center gap-2">
                <BarChart2 size={20} className="text-slate-400" />
                사용자별 성과 대시보드
            </h3>
            <div className="relative w-full max-w-xs">
                <Search size={18} className="absolute left-3 top-2.5 text-slate-500" />
                <input 
                    type="text"
                    placeholder="사용자 이름 검색..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg text-sm pl-10 pr-4 py-2 text-white focus:ring-1 focus:ring-blue-500"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                />
            </div>
        </div>
        
        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto custom-scrollbar">
            <table className="w-full text-sm text-left">
                <thead className="bg-slate-950 text-slate-400 font-bold">
                    <tr>
                        <SortableHeader label="사용자" sortKey="userName" />
                        <SortableHeader label="DB 배정" sortKey="assignedLeads" />
                        <SortableHeader label="상담 진행" sortKey="consultations" />
                        <SortableHeader label="상담 전환율" sortKey="conversionRate" />
                        <SortableHeader label="계약 완료" sortKey="contracts" />
                        <SortableHeader label="계약 전환율" sortKey="contractRate" />
                        <SortableHeader label="총 통화" sortKey="callStats.totalCalls" />
                        <SortableHeader label="총 통화 시간(분)" sortKey="callStats.totalDurationMinutes" />
                        <SortableHeader label="수임 약정액" sortKey="totalFeeContracted" />
                        <SortableHeader label="총 입금액" sortKey="totalFeeCollected" />
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                    {loading ? (
                        <tr><td colSpan={10} className="text-center py-16 text-slate-500">데이터 집계 중...</td></tr>
                    ) : sortedAndFilteredStats.length === 0 ? (
                        <tr><td colSpan={10} className="text-center py-16 text-slate-500">일치하는 사용자가 없습니다.</td></tr>
                    ) : (
                        sortedAndFilteredStats.map(user => (
                            <tr key={user.userId} className="hover:bg-slate-800/50">
                                <td className="px-4 py-3 font-bold text-white whitespace-nowrap">
                                    <Link to={`/admin/activity/${user.userId}`} className="text-blue-400 hover:underline">
                                        {user.userName}
                                    </Link>
                                </td>
                                <td className="px-4 py-3 text-slate-300">{formatNumber(user.assignedLeads)}</td>
                                <td className="px-4 py-3 text-slate-300">{formatNumber(user.consultations)}</td>
                                <td className={`px-4 py-3 font-medium ${user.conversionRate > 50 ? 'text-emerald-400' : 'text-slate-400'}`}>{user.conversionRate.toFixed(1)}%</td>
                                <td className="px-4 py-3 text-slate-300">{formatNumber(user.contracts)}</td>
                                <td className={`px-4 py-3 font-medium ${user.contractRate > 20 ? 'text-emerald-400' : 'text-slate-400'}`}>{user.contractRate.toFixed(1)}%</td>
                                <td className="px-4 py-3 text-slate-300">{formatNumber(user.callStats.totalCalls)}</td>
                                <td className="px-4 py-3 text-slate-300">{formatNumber(Math.round(user.callStats.totalDurationMinutes))}</td>
                                <td className="px-4 py-3 text-orange-400 font-medium">{formatKoreanCurrency(user.totalFeeContracted)}</td>
                                <td className="px-4 py-3 text-yellow-400 font-medium">{formatKoreanCurrency(user.totalFeeCollected)}</td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden">
            {loading ? (
                <div className="text-center py-16 text-slate-500">데이터 집계 중...</div>
            ) : sortedAndFilteredStats.length === 0 ? (
                <div className="text-center py-16 text-slate-500">일치하는 사용자가 없습니다.</div>
            ) : (
                <div className="divide-y divide-slate-800">
                    {sortedAndFilteredStats.map(user => (
                        <div key={user.userId} className="p-4 bg-slate-900 flex flex-col gap-4">
                            <div className="flex justify-between items-center">
                                <Link to={`/admin/activity/${user.userId}`} className="text-blue-400 font-bold text-lg hover:underline">
                                    {user.userName}
                                </Link>
                                <span className="text-xs text-slate-500">성과지표</span>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div className="bg-slate-950/50 p-3 rounded-lg border border-slate-800">
                                    <p className="text-slate-500 text-xs mb-1">영업 깔때기</p>
                                    <div className="flex justify-between text-slate-300 text-xs"><span>배정</span> <span>{user.assignedLeads}</span></div>
                                    <div className="flex justify-between text-slate-300 text-xs"><span>상담</span> <span>{user.consultations}</span></div>
                                    <div className="flex justify-between text-white font-bold text-xs border-t border-slate-700 pt-1 mt-1"><span>계약</span> <span>{user.contracts}</span></div>
                                </div>
                                <div className="bg-slate-950/50 p-3 rounded-lg border border-slate-800">
                                    <p className="text-slate-500 text-xs mb-1">전환율</p>
                                    <div className="flex justify-between text-slate-300 text-xs"><span>상담전환</span> <span className={user.conversionRate > 50 ? 'text-emerald-400' : ''}>{user.conversionRate.toFixed(0)}%</span></div>
                                    <div className="flex justify-between text-slate-300 text-xs"><span>계약전환</span> <span className={user.contractRate > 20 ? 'text-emerald-400' : ''}>{user.contractRate.toFixed(0)}%</span></div>
                                </div>
                                <div className="bg-slate-950/50 p-3 rounded-lg border border-slate-800 col-span-2 flex justify-between items-center">
                                    <div>
                                        <p className="text-slate-500 text-xs">수임 약정액</p>
                                        <p className="text-orange-400 font-bold">{formatKoreanCurrency(user.totalFeeContracted)}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-slate-500 text-xs">총 입금액</p>
                                        <p className="text-yellow-400 font-bold">{formatKoreanCurrency(user.totalFeeCollected)}</p>
                                    </div>
                                </div>
                                <div className="bg-slate-950/50 p-3 rounded-lg border border-slate-800 col-span-2 flex justify-between items-center">
                                    <div className="flex items-center gap-2">
                                        <PhoneCall size={14} className="text-purple-400"/>
                                        <span className="text-slate-300">{formatNumber(user.callStats.totalCalls)}건</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Clock size={14} className="text-pink-400"/>
                                        <span className="text-slate-300">{formatNumber(Math.round(user.callStats.totalDurationMinutes))}분</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>

      </div>
    </div>
  );
};

export default AdminActivityPage;
