import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { fetchConsultationHistory, fetchUsers, fetchSettings } from '../services/api';
import { ConsultationRecord, User, AppSettings } from '../types';
import { Search, Filter, ChevronRight, ArrowUpDown, Users as UsersIcon, Phone, Calendar } from 'lucide-react';
import { formatNumber } from '../utils';
import { useAuth } from '../contexts/AuthContext';

const ConsultationHistory: React.FC = () => {
  const [history, setHistory] = useState<ConsultationRecord[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedUserId, setSelectedUserId] = useState(''); // '' means All
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [settings, setSettings] = useState<AppSettings | null>(null);

  const { user, isAdmin } = useAuth();

  useEffect(() => {
    if (isAdmin) {
      const loadUsers = async () => {
        const usersData = await fetchUsers();
        setUsers(usersData.filter(u => u.status === 'approved'));
      };
      loadUsers();
    }
    const loadConfig = async () => {
        const s = await fetchSettings();
        setSettings(s);
    };
    loadConfig();
  }, [isAdmin]);

  useEffect(() => {
    if (user) {
      loadHistory();
    }
  }, [user, selectedUserId]);

  const loadHistory = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const targetUserId = isAdmin ? selectedUserId : user.id;
      const data = await fetchConsultationHistory({ query: '', status: '', dateRange: '' }, targetUserId);
      setHistory(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const sortedAndFilteredHistory = useMemo(() => {
    let filtered = history.filter(record => {
      const matchesQuery = record.clientName.toLowerCase().includes(query.toLowerCase()) || record.phone.includes(query);
      const matchesStatus = !statusFilter || record.status === statusFilter;
      return matchesQuery && matchesStatus;
    });

    filtered.sort((a, b) => {
      const dateA = new Date(a.consultDate).getTime();
      const dateB = new Date(b.consultDate).getTime();
      return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    });

    return filtered;
  }, [history, query, statusFilter, sortOrder]);

  const toggleSortOrder = () => {
    setSortOrder(prev => (prev === 'desc' ? 'asc' : 'desc'));
  };

  const getStatusBadge = (status: string) => {
    if (!settings) return <span className="bg-slate-800 text-slate-300 px-2 py-1 rounded-full text-xs font-medium">{status}</span>;
    
    const allStatuses = [...settings.statusConfig.preContract, ...settings.statusConfig.postContract];
    const statusConfig = allStatuses.find(s => s.key === status);
    
    if (statusConfig) {
        return <span className={`px-2 py-1 rounded-full text-xs font-medium text-white ${statusConfig.color} bg-opacity-80`}>{statusConfig.label}</span>;
    }
    return <span className="bg-slate-800 text-slate-300 px-2 py-1 rounded-full text-xs font-medium">{status}</span>;
  };
  
  const caseTypeMap = useMemo(() => {
    if (!settings) return {};
    return settings.caseTypes.reduce((acc, curr) => {
        acc[curr.key] = curr.label;
        return acc;
    }, {} as Record<string, string>);
  }, [settings]);

  const getCaseTypeLabel = (caseTypeKey: string) => {
    return caseTypeMap[caseTypeKey] || caseTypeKey;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-white">상담 내역 (History)</h1>
          <p className="text-slate-400 mt-1">
            {isAdmin ? '전체 사용자의 상담 이력을 조회합니다.' : '나의 상담 이력을 조회하고 관리합니다.'}
          </p>
        </div>
      </div>

      <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 text-slate-500" size={20} />
          <input 
            type="text" 
            placeholder="고객명 또는 전화번호 검색" 
            className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white placeholder-slate-600"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        {isAdmin && (
            <div className="w-full md:w-48 relative">
               <UsersIcon className="absolute left-3 top-3 text-slate-500" size={18} />
               <select 
                 className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 text-white"
                 value={selectedUserId}
                 onChange={(e) => setSelectedUserId(e.target.value)}
               >
                 <option value="">모든 담당자</option>
                 {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
               </select>
            </div>
        )}
        <div className="w-full md:w-48 relative">
           <Filter className="absolute left-3 top-3 text-slate-500" size={18} />
           <select 
             className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 text-white"
             value={statusFilter}
             onChange={(e) => setStatusFilter(e.target.value)}
           >
             <option value="">전체 상태</option>
             {settings?.statusConfig.preContract.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
             {settings?.statusConfig.postContract.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
           </select>
        </div>
      </div>

      <div className="bg-slate-900 rounded-xl border border-slate-800 shadow-lg overflow-hidden">
        {/* Desktop View */}
        <div className="hidden md:block">
            <table className="w-full text-left border-collapse">
            <thead className="bg-slate-950 border-b border-slate-800">
                <tr>
                <th className="px-6 py-4 text-sm font-semibold text-slate-400">고객명/연락처</th>
                {isAdmin && <th className="px-6 py-4 text-sm font-semibold text-slate-400">담당자</th>}
                <th className="px-6 py-4 text-sm font-semibold text-slate-400 cursor-pointer" onClick={toggleSortOrder}>
                    <div className="flex items-center gap-1">
                    상담일 <ArrowUpDown size={14} />
                    </div>
                </th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-400">유형</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-400">총 채무액</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-400">상태</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-400 text-right">관리</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
                {loading ? (
                <tr><td colSpan={isAdmin ? 7 : 6} className="text-center py-12 text-slate-500">로딩 중...</td></tr>
                ) : sortedAndFilteredHistory.length === 0 ? (
                <tr><td colSpan={isAdmin ? 7 : 6} className="text-center py-12 text-slate-500">검색 결과가 없습니다.</td></tr>
                ) : (
                sortedAndFilteredHistory.map(record => (
                    <tr key={record.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4">
                        <p className="font-bold text-slate-200">{record.clientName}</p>
                        <p className="text-xs text-slate-500">{record.phone}</p>
                    </td>
                    {isAdmin && (
                        <td className="px-6 py-4 text-slate-300 text-sm">{record.ownerName}</td>
                    )}
                    <td className="px-6 py-4 text-slate-400 text-sm">{record.consultDate}</td>
                    <td className="px-6 py-4">
                        <span className="inline-block px-2 py-1 bg-slate-800 text-slate-400 text-xs rounded border border-slate-700">{getCaseTypeLabel(record.caseType)}</span>
                    </td>
                    <td className="px-6 py-4 text-slate-300 font-medium">{formatNumber(record.debtAmount)}원</td>
                    <td className="px-6 py-4">{getStatusBadge(record.status)}</td>
                    <td className="px-6 py-4 text-right">
                        <Link to={`/case/${record.caseId}`} className="inline-flex items-center gap-1 text-sm font-medium text-blue-400 hover:text-blue-300 hover:underline">
                        상세 <ChevronRight size={14} />
                        </Link>
                    </td>
                    </tr>
                ))
                )}
            </tbody>
            </table>
        </div>

        {/* Mobile View */}
        <div className="md:hidden">
            {loading ? (
                <div className="text-center py-12 text-slate-500">로딩 중...</div>
            ) : sortedAndFilteredHistory.length === 0 ? (
                <div className="text-center py-12 text-slate-500">검색 결과가 없습니다.</div>
            ) : (
                <div className="divide-y divide-slate-800">
                    {sortedAndFilteredHistory.map(record => (
                        <div key={record.id} className="p-4 hover:bg-slate-800/50 active:bg-slate-800/50 transition-colors flex flex-col gap-3">
                            <div className="flex justify-between items-start">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <p className="font-bold text-white text-lg">{record.clientName}</p>
                                        {getStatusBadge(record.status)}
                                    </div>
                                    <div className="flex items-center gap-2 mt-1 text-slate-400 text-sm">
                                        <Phone size={14} /> {record.phone}
                                    </div>
                                </div>
                                <span className="inline-block px-2 py-1 bg-slate-800 text-slate-400 text-xs rounded border border-slate-700 whitespace-nowrap">
                                    {getCaseTypeLabel(record.caseType)}
                                </span>
                            </div>
                            
                            <div className="bg-slate-950/50 rounded-lg p-3 text-sm grid grid-cols-2 gap-2">
                                <div>
                                    <span className="text-slate-500 text-xs block mb-0.5">상담일</span>
                                    <span className="text-slate-300 flex items-center gap-1"><Calendar size={12}/> {record.consultDate}</span>
                                </div>
                                {isAdmin && (
                                    <div>
                                        <span className="text-slate-500 text-xs block mb-0.5">담당자</span>
                                        <span className="text-slate-300">{record.ownerName}</span>
                                    </div>
                                )}
                                <div className="col-span-2 pt-2 border-t border-slate-800">
                                    <span className="text-slate-500 text-xs block mb-0.5">총 채무액</span>
                                    <span className="text-white font-mono font-medium">{formatNumber(record.debtAmount)}원</span>
                                </div>
                            </div>
                            
                            <Link to={`/case/${record.caseId}`} className="flex items-center justify-center w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm font-medium mt-1">
                                상세 내역 보기 <ChevronRight size={16} />
                            </Link>
                        </div>
                    ))}
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default ConsultationHistory;
