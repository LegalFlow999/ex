
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { fetchFeeData } from '../services/api';
import { FeeData } from '../types';
import { CreditCard, CheckCircle2, AlertCircle, Calendar, ArrowLeft, TrendingUp, Clock } from 'lucide-react'; // FIX: Added Clock icon
import { formatNumber, formatKoreanCurrency } from '../utils';
import { useNavigate } from 'react-router-dom';

const ClientFees: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [feeData, setFeeData] = useState<FeeData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user && (user as any).caseId) {
            loadFeeData((user as any).caseId);
        }
    }, [user]);

    const loadFeeData = async (caseId: string) => {
        setLoading(true);
        try {
            const data = await fetchFeeData(caseId);
            if (data.length > 0) setFeeData(data[0]);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="text-center p-12 text-slate-500">데이터를 불러오는 중...</div>;
    if (!feeData) return <div className="text-center p-12 text-slate-500">수임료 정보가 없습니다.</div>;

    const progress = feeData.totalFee > 0 ? (feeData.paidAmount / feeData.totalFee) * 100 : 0;

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-20">
            <div className="flex items-center gap-4">
                <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 transition-colors"><ArrowLeft/></button>
                <h1 className="text-3xl font-black text-white">수임료 납부 현황</h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 shadow-xl flex flex-col justify-center">
                    <div className="flex items-center gap-4 mb-6">
                        <div className="p-4 bg-blue-900/30 rounded-2xl text-blue-400">
                            <TrendingUp size={32} />
                        </div>
                        <div>
                            <p className="text-slate-500 font-bold uppercase text-xs tracking-widest">납부 진행률</p>
                            <p className="text-4xl font-black text-white">{Math.round(progress)}%</p>
                        </div>
                    </div>
                    <div className="h-4 w-full bg-slate-800 rounded-full overflow-hidden mb-2">
                        <div className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 transition-all duration-1000" style={{ width: `${progress}%` }}></div>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500 font-bold px-1">
                        <span>{formatKoreanCurrency(feeData.paidAmount)} 납부</span>
                        <span>잔액 {formatKoreanCurrency(feeData.remainingAmount)}</span>
                    </div>
                </div>

                <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 shadow-xl space-y-4">
                    <div className="flex justify-between items-center py-3 border-b border-slate-800">
                        <span className="text-slate-400 font-medium">총 약정 수임료</span>
                        <span className="text-white font-bold text-lg">{formatNumber(feeData.totalFee)}원</span>
                    </div>
                    <div className="flex justify-between items-center py-3 border-b border-slate-800">
                        <span className="text-slate-400 font-medium">납부 완료액</span>
                        <span className="text-emerald-400 font-bold text-lg">{formatNumber(feeData.paidAmount)}원</span>
                    </div>
                    <div className="flex justify-between items-center py-3">
                        <span className="text-slate-400 font-medium">남은 납부액</span>
                        <span className="text-red-400 font-bold text-lg">{formatNumber(feeData.remainingAmount)}원</span>
                    </div>
                </div>
            </div>

            <div className="bg-slate-900 rounded-3xl border border-slate-800 shadow-lg overflow-hidden">
                <div className="p-6 border-b border-slate-800 bg-slate-800/50">
                    <h3 className="font-bold text-white flex items-center gap-2"><Calendar size={20} className="text-blue-500"/> 상세 납부 일정</h3>
                </div>
                <div className="divide-y divide-slate-800">
                    {feeData.installments.map((inst, idx) => (
                        <div key={inst.id} className={`p-6 flex items-center justify-between transition-colors ${inst.isPaid ? 'bg-emerald-950/10' : ''}`}>
                            <div className="flex items-center gap-6">
                                <div className="text-center min-w-[50px]">
                                    <p className="text-[10px] text-slate-500 font-bold uppercase">{idx + 1}회차</p>
                                    <p className="font-black text-white">{inst.dueDate.split('-')[1]}/{inst.dueDate.split('-')[2]}</p>
                                </div>
                                <div>
                                    <p className="font-bold text-white text-lg">{formatNumber(inst.amount)}원</p>
                                    <p className="text-xs text-slate-500">납부 기한: {inst.dueDate}</p>
                                </div>
                            </div>
                            <div>
                                {inst.isPaid ? (
                                    <div className="flex items-center gap-2 px-4 py-2 bg-emerald-900/30 text-emerald-400 rounded-xl border border-emerald-800/50 text-xs font-bold">
                                        <CheckCircle2 size={14}/> 납부완료
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-slate-400 rounded-xl border border-slate-700 text-xs font-bold">
                                        <Clock size={14}/> 납부예정
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            
            <div className="bg-slate-800/30 p-6 rounded-3xl border border-slate-800 flex items-start gap-4">
                <div className="p-2 bg-slate-700 rounded-lg text-slate-300"><AlertCircle size={20}/></div>
                <div>
                    <h5 className="font-bold text-white text-sm">입금 계좌 안내</h5>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        계약 시 안내받으신 전용 계좌로 입금해 주시기 바랍니다. <br/>
                        입금 확인은 담당자가 수동으로 처리하므로 최대 24시간이 소요될 수 있습니다.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ClientFees;
