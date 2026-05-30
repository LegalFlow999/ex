import React, { useState, useEffect, useMemo } from 'react';
import { fetchContracts, fetchUsers } from '../services/api';
import { Contract, User } from '../types';
import { PenTool, CheckCircle, Clock, FileText, Search, ExternalLink, RefreshCw, ArrowUpDown, Filter, User as UserIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatNumber } from '../utils';
import { useAuth } from '../contexts/AuthContext';

const ContractManagementPage: React.FC = () => {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedUserId, setSelectedUserId] = useState<string>(''); // '' for All
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' }>({ key: 'createdDate', direction: 'desc' });

  const { user, isAdmin } = useAuth();

  useEffect(() => {
    if (user) {
      loadInitialData();
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadContracts();
    }
  }, [selectedUserId, user]);

  const loadInitialData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      if (isAdmin) {
        const usersData = await fetchUsers();
        setUsers(usersData.filter(u => u.status === 'approved'));
      }
      await loadContracts();
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  };

  const loadContracts = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const targetUserId = isAdmin ? selectedUserId : user.id;
      const data = await fetchContracts(targetUserId || undefined);
      setContracts(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const sortedAndFilteredContracts = useMemo(() => {
    let filtered = contracts.filter(c => {
      const matchesSearch = c.clientInfo.name.includes(search) || c.caseId.includes(search);
      const matchesFilter = filter === 'all' || c.status === filter;
      return matchesSearch && matchesFilter;
    });

    filtered.sort((a, b) => {
      const dateA = new Date(a.completedDate || a.sentDate || a.createdDate).getTime();
      const dateB = new Date(b.completedDate || b.sentDate || b.createdDate).getTime();
      return sortConfig.direction === 'desc' ? dateB - dateA : dateA - dateB;
    });

    return filtered;
  }, [contracts, search, filter, sortConfig]);

  const toggleSort = () => {
    setSortConfig(prev => ({ ...prev, direction: prev.direction === 'desc' ? 'asc' : 'desc' }));
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft': return <span className="bg-slate-700 text-slate-300 px-2 py-1 rounded text-xs">작성중</span>;
      case 'sent': return <span className="bg-orange-900/50 text-orange-300 px-2 py-1 rounded text-xs border border-orange-800">서명대기</span>;
      case 'viewed': return <span className="bg-blue-900/50 text-blue-300 px-2 py-1 rounded text-xs border border-blue-800">고객확인</span>;
      case 'completed': return <span className="bg-emerald-900/50 text-emerald-300 px-2 py-1 rounded text-xs border border-emerald-800">서명완료</span>;
      case 'canceled': return <span className="bg-red-900/50 text-red-300 px-2 py-1 rounded text-xs border border-red-800">취소됨</span>;
      default: return null;
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <PenTool className="text-blue-500" size={32} /> 전자 계약 관리
          </h1>
          <p className="text-slate-400 mt-1">{isAdmin ? '팀 전체의 계약 진행 상황을 관리합니다.' : '나의 계약서 발송 및 서명 현황을 관리합니다.'}</p>
        </div>
        <button onClick={loadContracts} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-colors">
          <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-blue-900/20 rounded-lg text-blue-400">
              <FileText size={24} />
            </div>
            <span className="text-2xl font-bold text-white">{contracts.length}</span>
          </div>
          <p className="text-slate-400 text-sm">전체 계약 건수</p>
        </div>
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-orange-900/20 rounded-lg text-orange-400">
              <Clock size={24} />
            </div>
            <span className="text-2xl font-bold text-white">{contracts.filter(c => c.status === 'sent' || c.status === 'viewed').length}</span>
          </div>
          <p className="text-slate-400 text-sm">서명 진행중</p>
        </div>
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-emerald-900/20 rounded-lg text-emerald-400">
              <CheckCircle size={24} />
            </div>
            <span className="text-2xl font-bold text-white">{contracts.filter(c => c.status === 'completed').length}</span>
          </div>
          <p className="text-slate-400 text-sm">계약 완료</p>
        </div>
      </div>

      {/* Contract List */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 shadow-lg overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
            {['all', 'draft', 'sent', 'completed'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${filter === f ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
              >
                {f === 'all' ? '전체' : f === 'draft' ? '작성중' : f === 'sent' ? '진행중' : '완료'}
              </button>
            ))}
          </div>
          <div className="flex gap-2 w-full md:w-auto">
             {isAdmin && (
                <div className="relative w-full md:w-48">
                  <UserIcon className="absolute left-3 top-3 text-slate-500" size={18} />
                  <select
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700 rounded-lg text-white text-sm focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">모든 담당자</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
              )}
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-3 text-slate-500" size={18} />
              <input
                type="text"
                placeholder="고객명, 사건ID 검색"
                className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-blue-500 placeholder-slate-600 text-sm"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950 text-slate-400">
              <tr>
                <th className="px-6 py-3 font-semibold">고객명</th>
                <th className="px-6 py-3 font-semibold">사건 ID</th>
                {isAdmin && <th className="px-6 py-3 font-semibold">담당자</th>}
                <th className="px-6 py-3 font-semibold">수임료</th>
                <th className="px-6 py-3 font-semibold">진행상태</th>
                <th className="px-6 py-3 font-semibold cursor-pointer" onClick={toggleSort}>
                  <div className="flex items-center gap-1">
                    최근 업데이트 <ArrowUpDown size={14} />
                  </div>
                </th>
                <th className="px-6 py-3 font-semibold text-right">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <tr><td colSpan={isAdmin ? 8 : 7} className="p-8 text-center text-slate-500">로딩 중...</td></tr>
              ) : sortedAndFilteredContracts.length === 0 ? (
                <tr><td colSpan={isAdmin ? 8 : 7} className="p-8 text-center text-slate-500">데이터가 없습니다.</td></tr>
              ) : (
                sortedAndFilteredContracts.map(c => (
                  <tr key={c.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-200">{c.clientInfo.name}</td>
                    <td className="px-6 py-4">
                      <Link to={`/case/${c.caseId}`} className="text-blue-400 hover:underline">{c.caseId}</Link>
                    </td>
                    {isAdmin && <td className="px-6 py-4 text-slate-300">{c.handlerName}</td>}
                    <td className="px-6 py-4 text-slate-300">{formatNumber(c.fees.totalAttorneyFee)}원</td>
                    <td className="px-6 py-4">{getStatusBadge(c.status)}</td>
                    <td className="px-6 py-4 text-slate-500">
                      {new Date(c.completedDate || c.sentDate || c.createdDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                       <Link to={`/case/${c.caseId}/contract`} className="flex items-center justify-end gap-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded ml-auto transition-colors border border-slate-700">
                          <FileText size={14} /> 문서보기/편집
                        </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden">
            {loading ? (
                <div className="p-8 text-center text-slate-500">로딩 중...</div>
            ) : sortedAndFilteredContracts.length === 0 ? (
                <div className="p-8 text-center text-slate-500">데이터가 없습니다.</div>
            ) : (
                <div className="divide-y divide-slate-800">
                    {sortedAndFilteredContracts.map(c => (
                        <div key={c.id} className="p-4 hover:bg-slate-800/30 transition-colors flex flex-col gap-3">
                            <div className="flex justify-between items-start">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-bold text-white text-lg">{c.clientInfo.name}</h3>
                                        <Link to={`/case/${c.caseId}`} className="text-xs text-blue-400 hover:underline bg-slate-800 px-2 py-0.5 rounded">{c.caseId}</Link>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1">계약일: {c.contractDate}</p>
                                </div>
                                {getStatusBadge(c.status)}
                            </div>
                            
                            <div className="grid grid-cols-2 gap-2 text-sm bg-slate-950/50 p-3 rounded-lg border border-slate-800/50">
                                <div>
                                    <p className="text-xs text-slate-500 block mb-0.5">수임료</p>
                                    <p className="text-slate-200 font-bold">{formatNumber(c.fees.totalAttorneyFee)}원</p>
                                </div>
                                <div>
                                    <p className="text-xs text-slate-500 block mb-0.5">최근 업데이트</p>
                                    <p className="text-slate-200">{new Date(c.completedDate || c.sentDate || c.createdDate).toLocaleDateString()}</p>
                                </div>
                                {isAdmin && (
                                    <div className="col-span-2 pt-2 mt-1 border-t border-slate-800">
                                        <span className="text-xs text-slate-500 mr-2">담당자:</span>
                                        <span className="text-slate-300 text-xs">{c.handlerName}</span>
                                    </div>
                                )}
                            </div>

                            <Link to={`/case/${c.caseId}/contract`} className="flex items-center justify-center gap-2 w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm font-bold border border-slate-700 transition-colors">
                                <FileText size={16} /> 문서보기 및 편집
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

export default ContractManagementPage;