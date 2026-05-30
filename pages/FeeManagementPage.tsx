
import React, { useState, useEffect, useMemo } from 'react';
import { fetchFeeData, updateFeeStatus, fetchUsers } from '../services/api';
import { FeeData, User, FeeInstallment } from '../types';
import { CreditCard, CheckCircle2, Circle, Search, TrendingUp, AlertCircle, DollarSign, ArrowUpDown, Filter, User as UserIcon, X, Wallet, MessageSquare, Clock, AlertTriangle } from 'lucide-react';
import { formatKoreanCurrency, formatNumber } from '../utils';
import { useAuth } from '../contexts/AuthContext';
import MoneyInput from '../components/MoneyInput';

const FeeManagementPage: React.FC = () => {
  const [fees, setFees] = useState<FeeData[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedUserId, setSelectedUserId] = useState<string>(''); 

  // Payment Modal State
  const [payingInst, setPayingInst] = useState<{ caseId: string, item: FeeInstallment } | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);

  const { user, isAdmin } = useAuth();

  useEffect(() => {
    if (user) {
      loadInitialData();
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadFees();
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
      await loadFees();
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const loadFees = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const targetUserId = isAdmin ? selectedUserId : user.id;
      const data = await fetchFeeData(targetUserId || undefined);
      setFees(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const openPaymentModal = (caseId: string, item: FeeInstallment) => {
      setPayingInst({ caseId, item });
      const remaining = item.amount - (item.paidAmount || 0);
      setPaymentAmount(remaining);
  };

  const handlePaymentSubmit = async () => {
    if (!payingInst || paymentAmount <= 0) return;
    
    const success = await updateFeeStatus(payingInst.caseId, payingInst.item.id, paymentAmount);
    if (success) {
      alert(`${formatNumber(paymentAmount)}원 입금 처리가 완료되었습니다.`);
      setPayingInst(null);
      setPaymentAmount(0);
      loadFees(); 
    } else {
        alert("입금 처리에 실패했습니다.");
    }
  };
  
  const handleSendReminder = (clientName: string, amount: number, date: string) => {
      alert(`[SMS 발송 시뮬레이션]\n수신: ${clientName}\n내용: ${date} 납부 예정인 수임료 ${formatNumber(amount)}원이 미납되었습니다. 확인 부탁드립니다.`);
  };
  
  const getNextDueDate = (fee: FeeData): string => {
    const unpaid = fee.installments.filter(i => !i.isPaid).sort((a,b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
    return unpaid.length > 0 ? unpaid[0].dueDate : '완납';
  };
  
  const sortedAndFilteredFees = useMemo(() => {
    let filtered = fees.filter(f => f.clientName.includes(search) || f.caseId.includes(search));
    
    filtered.sort((a, b) => {
        const dateA = getNextDueDate(a);
        const dateB = getNextDueDate(b);

        if (dateA === '완납' && dateB === '완납') return 0;
        if (dateA === '완납') return 1;
        if (dateB === '완납') return -1;

        return sortOrder === 'desc' 
          ? new Date(dateB).getTime() - new Date(dateA).getTime() 
          : new Date(dateA).getTime() - new Date(dateB).getTime();
    });

    return filtered;
  }, [fees, search, sortOrder]);


  const totalRevenue = fees.reduce((sum, f) => sum + f.totalFee, 0);
  const totalCollected = fees.reduce((sum, f) => sum + f.paidAmount, 0);
  const collectionRate = totalRevenue > 0 ? (totalCollected / totalRevenue) * 100 : 0;
  
  const totalOverdueAmount = fees.reduce((sum, f) => {
      const today = new Date();
      today.setHours(0,0,0,0);
      return sum + f.installments.filter(i => !i.isPaid && new Date(i.dueDate) < today).reduce((s, i) => s + (i.amount - (i.paidAmount||0)), 0);
  }, 0);

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12 relative">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <CreditCard className="text-blue-500" size={32} /> 수임료 관리
          </h1>
          <p className="text-slate-400 mt-1">{isAdmin ? '팀 전체 매출채권 및 수납 현황을 관리합니다.' : '나의 수임료 납부 스케줄 및 미납 내역을 모니터링합니다.'}</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-lg">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-900/30 rounded-lg text-blue-400"><DollarSign size={20} /></div>
            <span className="text-slate-400 text-sm font-bold uppercase">총 수임 약정액</span>
          </div>
          <p className="text-2xl font-bold text-white">{formatKoreanCurrency(totalRevenue)}</p>
        </div>
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-lg">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-emerald-900/30 rounded-lg text-emerald-400"><CheckCircle2 size={20} /></div>
            <span className="text-slate-400 text-sm font-bold uppercase">총 입금액 (회수)</span>
          </div>
          <p className="text-2xl font-bold text-emerald-400">{formatKoreanCurrency(totalCollected)}</p>
        </div>
         <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-lg">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-red-900/30 rounded-lg text-red-400"><AlertTriangle size={20} /></div>
            <span className="text-slate-400 text-sm font-bold uppercase">현재 연체금</span>
          </div>
          <p className="text-2xl font-bold text-red-400">{formatKoreanCurrency(totalOverdueAmount)}</p>
        </div>
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-lg">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-indigo-900/30 rounded-lg text-indigo-400"><TrendingUp size={20} /></div>
            <span className="text-slate-400 text-sm font-bold uppercase">회수율</span>
          </div>
          <div className="flex items-end gap-2">
             <p className="text-2xl font-bold text-indigo-400">{collectionRate.toFixed(1)}%</p>
             <div className="flex-1 pb-2">
               <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                 <div className={`h-full rounded-full ${collectionRate === 100 ? 'bg-emerald-500' : 'bg-blue-500'}`} style={{ width: `${collectionRate}%` }}></div>
               </div>
             </div>
          </div>
        </div>
      </div>

      {/* Search & List */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-lg overflow-hidden">
        <div className="p-6 border-b border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4">
           <h3 className="font-bold text-lg text-white">의뢰인별 납부 상세 현황</h3>
           <div className="flex flex-col md:flex-row gap-2 w-full md:w-auto">
              {isAdmin && (
                <div className="relative w-full md:w-48">
                  <UserIcon className="absolute left-3 top-3 text-slate-500" size={18} />
                  <select
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700 rounded-lg text-white text-sm"
                  >
                    <option value="">모든 담당자</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
              )}
              <div className="relative w-full md:w-auto">
                <button
                  onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                  className="w-full flex items-center justify-center gap-2 pl-3 pr-4 py-2.5 bg-slate-950 border border-slate-700 rounded-lg text-white text-sm"
                >
                  <ArrowUpDown size={16} className="text-slate-500" />
                  <span>{sortOrder === 'desc' ? '최신순' : '오래된순'}</span>
                </button>
              </div>
              <div className="relative w-full md:w-72">
                <Search className="absolute left-3 top-3 text-slate-500" size={18} />
                <input 
                  type="text" 
                  placeholder="고객명, 사건번호 검색" 
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-blue-500 placeholder-slate-600 text-sm"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
           </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-500">로딩 중...</div>
        ) : sortedAndFilteredFees.length === 0 ? (
          <div className="p-12 text-center text-slate-500">데이터가 없습니다.</div>
        ) : (
          <div className="divide-y divide-slate-800">
            {sortedAndFilteredFees.map(fee => {
              const progress = fee.totalFee > 0 ? (fee.paidAmount / fee.totalFee) * 100 : 0;
              return (
                <div key={fee.caseId} className="p-6 hover:bg-slate-800/30 transition-colors">
                  <div className="flex flex-col lg:flex-row justify-between gap-6 mb-6">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="font-bold text-xl text-white">{fee.clientName}</span>
                        <span className="text-xs px-2.5 py-1 bg-slate-800 text-slate-400 rounded-full border border-slate-700 font-mono">{fee.caseId}</span>
                        {isAdmin && <span className="text-xs font-bold text-indigo-400 bg-indigo-900/20 px-2 py-1 rounded">담당: {fee.ownerName}</span>}
                      </div>
                      
                      <div className="flex gap-6 mt-3">
                          <div>
                              <p className="text-xs text-slate-500 mb-1">총 약정액</p>
                              <p className="text-lg font-bold text-slate-200">{formatNumber(fee.totalFee)}원</p>
                          </div>
                          <div>
                              <p className="text-xs text-slate-500 mb-1">입금 완료</p>
                              <p className="text-lg font-bold text-emerald-400">{formatNumber(fee.paidAmount)}원</p>
                          </div>
                          <div>
                              <p className="text-xs text-slate-500 mb-1">미수 잔액</p>
                              <p className="text-lg font-bold text-red-400">{formatNumber(fee.remainingAmount)}원</p>
                          </div>
                      </div>
                    </div>
                    
                    <div className="flex flex-col justify-center min-w-[200px]">
                       <div className="flex justify-between text-xs text-slate-400 mb-2 font-bold">
                         <span>납부 진행률</span>
                         <span>{Math.round(progress)}%</span>
                       </div>
                       <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                         <div className={`h-full rounded-full transition-all duration-1000 ${progress === 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-blue-600 to-indigo-500'}`} style={{ width: `${progress}%` }}></div>
                       </div>
                    </div>
                  </div>

                  {/* Installments Visual Timeline */}
                  <div className="relative pl-4 border-l-2 border-slate-800 space-y-6">
                    {fee.installments.map((inst, idx) => {
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      const dueDate = new Date(inst.dueDate);
                      const isOverdue = !inst.isPaid && dueDate < today;
                      const paidAmount = inst.paidAmount || 0;
                      const isPartial = paidAmount > 0 && paidAmount < inst.amount;
                      
                      return (
                        <div key={inst.id} className="relative">
                            {/* Timeline Dot */}
                            <div className={`absolute -left-[21px] top-2 w-3 h-3 rounded-full border-2 ${
                                inst.isPaid ? 'bg-emerald-500 border-emerald-500' : 
                                isOverdue ? 'bg-slate-900 border-red-500' : 
                                'bg-slate-900 border-slate-600'
                            }`}></div>
                            
                            <div className={`
                                flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl border transition-all
                                ${inst.isPaid ? 'bg-emerald-950/10 border-emerald-900/30 opacity-70' : 
                                  isOverdue ? 'bg-red-950/20 border-red-900/50 shadow-md' : 
                                  'bg-slate-950 border-slate-800'}
                            `}>
                                <div className="flex items-center gap-4">
                                    <div className="text-center min-w-[60px]">
                                        <p className="text-xs text-slate-500 mb-0.5">{idx + 1}회차</p>
                                        <p className={`font-bold ${isOverdue ? 'text-red-400' : 'text-slate-300'}`}>
                                            {inst.dueDate.slice(5)}
                                        </p>
                                    </div>
                                    
                                    <div>
                                        <p className="font-bold text-white text-lg">
                                            {formatNumber(inst.amount)}원
                                        </p>
                                        <div className="text-xs flex items-center gap-2 mt-1">
                                            {inst.isPaid ? (
                                                <span className="text-emerald-500 font-bold flex items-center gap-1"><CheckCircle2 size={12}/> 완납 ({inst.paidDate})</span>
                                            ) : isPartial ? (
                                                <span className="text-indigo-400 font-bold">부분납부: {formatNumber(paidAmount)}원 (잔액: {formatNumber(inst.amount - paidAmount)}원)</span>
                                            ) : isOverdue ? (
                                                <span className="text-red-400 font-bold flex items-center gap-1"><AlertCircle size={12}/> 미납 (연체중)</span>
                                            ) : (
                                                <span className="text-slate-500">납부 예정</span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 mt-3 sm:mt-0 w-full sm:w-auto justify-end">
                                    {!inst.isPaid && isOverdue && (
                                        <button 
                                            onClick={() => handleSendReminder(fee.clientName, inst.amount - paidAmount, inst.dueDate)}
                                            className="px-3 py-1.5 bg-red-900/30 hover:bg-red-900/50 text-red-300 text-xs rounded-lg border border-red-800/50 transition-colors flex items-center gap-1"
                                        >
                                            <MessageSquare size={14}/> 독촉 문자
                                        </button>
                                    )}
                                    
                                    {!inst.isPaid && (
                                        <button 
                                            onClick={() => openPaymentModal(fee.caseId, inst)}
                                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-lg transition-colors flex items-center gap-1 shadow-md"
                                        >
                                            <Wallet size={16}/> 입금 처리
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Payment Modal */}
      {payingInst && (
          <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
              <div className="bg-slate-900 w-full max-w-sm rounded-2xl shadow-2xl border border-slate-700 overflow-hidden transform transition-all scale-100 animate-fade-in">
                  <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-800">
                      <h3 className="font-bold text-white text-lg flex items-center gap-2">
                          <Wallet size={20} className="text-emerald-400"/> 입금 확인
                      </h3>
                      <button 
                          onClick={() => setPayingInst(null)}
                          className="text-slate-400 hover:text-white p-1 rounded-full hover:bg-slate-700 transition-colors"
                      >
                          <X size={20} />
                      </button>
                  </div>
                  
                  <div className="p-6 space-y-4">
                      <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-sm">
                          <div className="flex justify-between mb-1">
                              <span className="text-slate-400">납부 예정일</span>
                              <span className="text-slate-200">{payingInst.item.dueDate}</span>
                          </div>
                          <div className="flex justify-between mb-1">
                              <span className="text-slate-400">약정 금액</span>
                              <span className="text-white font-bold">{formatNumber(payingInst.item.amount)}원</span>
                          </div>
                          <div className="flex justify-between pt-2 border-t border-slate-800">
                              <span className="text-slate-400">기납부액</span>
                              <span className="text-indigo-400">{formatNumber(payingInst.item.paidAmount || 0)}원</span>
                          </div>
                      </div>

                      <div>
                          <label className="block text-sm font-bold text-slate-300 mb-2">실제 입금액 입력</label>
                          <MoneyInput 
                              value={paymentAmount} 
                              onValueChange={setPaymentAmount} 
                              autoFocus 
                              placeholder="금액 입력"
                          />
                          <p className="text-xs text-slate-500 mt-2 text-right">
                              * 잔액: {formatNumber(Math.max(0, (payingInst.item.amount - (payingInst.item.paidAmount || 0)) - paymentAmount))}원
                          </p>
                      </div>

                      <button 
                          onClick={handlePaymentSubmit}
                          disabled={paymentAmount <= 0}
                          className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2"
                      >
                          입금 처리
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default FeeManagementPage;
