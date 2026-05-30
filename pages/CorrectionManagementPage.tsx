
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchCorrectionOrder, updateCorrectionItem, analyzeCorrectionOrder } from '../services/api';
import { CorrectionOrder, CorrectionItem } from '../types';
import { ArrowLeft, CheckCircle, Clock, FileText, AlertCircle, Upload, ChevronDown, ChevronUp, Save, Send, Sparkles, Loader2, Lock, Unlock, Trash2, Eye } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const CorrectionManagementPage: React.FC = () => {
    const { id: caseId } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();
    const isClient = user?.role === 'client';
    
    const [order, setOrder] = useState<CorrectionOrder | null>(null);
    const [loading, setLoading] = useState(true);
    const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    useEffect(() => {
        if (!caseId) return;
        loadOrder();
    }, [caseId]);

    const loadOrder = async () => {
        setLoading(true);
        try {
            const data = await fetchCorrectionOrder(caseId!);
            setOrder(data);
            if (data) {
                const initialExpanded: Record<string, boolean> = {};
                data.items.forEach(item => {
                    if (item.status !== 'completed') initialExpanded[item.id] = true;
                });
                setExpandedItems(initialExpanded);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleFileAnalysis = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (isClient) return; // 의뢰인은 분석 기능을 사용할 수 없음
        const file = e.target.files?.[0];
        if (!file || !caseId) return;

        setIsAnalyzing(true);
        const reader = new FileReader();
        reader.onloadend = async () => {
            try {
                const base64 = (reader.result as string).split(',')[1];
                const analysisResult = await analyzeCorrectionOrder(base64, file.type);
                const newOrder: CorrectionOrder = {
                    id: `corr-${caseId}`,
                    caseId,
                    receivedDate: analysisResult.receivedDate,
                    dueDate: analysisResult.dueDate,
                    status: 'in_progress',
                    items: analysisResult.items.map((it: any, idx: number) => ({
                        id: `itm-${idx}-${Date.now()}`,
                        orderText: it.orderText,
                        responseText: '',
                        status: 'pending'
                    }))
                };
                setOrder(newOrder);
                localStorage.setItem(`mock_correction_${caseId}`, JSON.stringify(newOrder));
            } catch (error) {
                alert("분석에 실패했습니다.");
            } finally {
                setIsAnalyzing(false);
            }
        };
        reader.readAsDataURL(file);
    };

    const toggleExpand = (itemId: string) => {
        setExpandedItems(prev => ({ ...prev, [itemId]: !prev[itemId] }));
    };

    const handleResponseChange = (itemId: string, text: string) => {
        if (!order) return;
        const item = order.items.find(i => i.id === itemId);
        if (item?.status === 'completed' && isClient) return; // 완료된 항목은 의뢰인이 수정 불가

        setOrder({
            ...order,
            items: order.items.map(i => i.id === itemId ? { ...i, responseText: text, status: 'drafting' } : i)
        });
    };

    const handleAction = async (itemId: string, newStatus: 'pending' | 'drafting' | 'completed') => {
        if (!order) return;
        const item = order.items.find(i => i.id === itemId);
        if (!item) return;

        // 의뢰인은 오직 '작성 완료(completed)'로만 보낼 수 있음
        if (isClient && newStatus !== 'completed' && item.status === 'completed') {
            alert("완료된 보정 사항은 전문가만 수정할 수 있습니다.");
            return;
        }

        await updateCorrectionItem(order.id, itemId, { status: newStatus, responseText: item.responseText });
        setOrder({
            ...order,
            items: order.items.map(i => i.id === itemId ? { ...i, status: newStatus } : i)
        });
        
        if (newStatus === 'completed') {
            setExpandedItems(prev => ({ ...prev, [itemId]: false }));
        }
    };

    if (loading) return <div className="flex justify-center items-center h-96"><Loader2 className="animate-spin text-blue-500" /></div>;

    if (!order) return (
        <div className="max-w-4xl mx-auto p-12 text-center">
            <div className="bg-slate-900 p-12 rounded-3xl border-2 border-dashed border-slate-800">
                <AlertCircle className="mx-auto text-slate-600 mb-4" size={48} />
                <h2 className="text-2xl font-bold text-white mb-4">대기 중인 보정 명령이 없습니다.</h2>
                <p className="text-slate-400 mb-8">법원에서 송달된 보정 권고가 있을 경우 여기에 표시됩니다.</p>
                {!isClient && (
                    <button onClick={() => fileInputRef.current?.click()} className="px-6 py-3 bg-blue-600 text-white rounded-xl font-bold flex items-center gap-2 mx-auto">
                        <Sparkles size={18}/> 보정 권고 수동 등록
                    </button>
                )}
                <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileAnalysis} accept="image/*,application/pdf" />
            </div>
        </div>
    );

    const completedCount = order.items.filter(i => i.status === 'completed').length;
    const progress = Math.round((completedCount / order.items.length) * 100);

    return (
        <div className="max-w-5xl mx-auto pb-20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-800 rounded-full text-slate-400"><ArrowLeft size={20} /></button>
                    <div>
                        <h1 className="text-3xl font-bold text-white flex items-center gap-2">
                             보정 권고 대응 센터
                             {isClient && <span className="text-xs bg-indigo-900/50 text-indigo-300 px-2 py-1 rounded border border-indigo-700 font-normal ml-2">의뢰인 협업 모드</span>}
                        </h1>
                        <p className="text-slate-400 text-sm mt-1">
                            법원 송달일: {order.receivedDate} | 제출 기한: <span className="text-orange-400 font-bold">{order.dueDate}</span>
                        </p>
                    </div>
                </div>
                {!isClient && (
                    <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-slate-200 rounded-lg border border-slate-700 hover:bg-slate-700">
                        <Upload size={16} /> 신규 보정 추가
                    </button>
                )}
            </div>

            {/* Progress Bar */}
            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 mb-8 shadow-xl">
                <div className="flex justify-between items-end mb-2">
                    <span className="text-sm font-bold text-slate-500">전체 대응 진행률</span>
                    <span className="text-2xl font-black text-blue-400">{progress}%</span>
                </div>
                <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 transition-all duration-1000" style={{ width: `${progress}%` }}></div>
                </div>
            </div>

            {/* Warning for Clients */}
            {isClient && (
                <div className="bg-blue-900/10 border border-blue-900/30 p-4 rounded-xl flex items-start gap-3 mb-8">
                    <Info className="text-blue-400 shrink-0" size={20} />
                    <p className="text-sm text-blue-200 leading-relaxed">
                        법원에서 요청한 각 항목에 대해 소명 내용을 작성하고 관련 서류를 업로드해주세요.<br/>
                        <strong>'작성 완료'</strong>를 누르시면 전문가가 검토를 시작하며, 이후에는 내용을 수정하실 수 없습니다.
                    </p>
                </div>
            )}

            {/* Correction Items List */}
            <div className="space-y-4">
                {order.items.map((item, idx) => {
                    const isExpanded = expandedItems[item.id];
                    const isLocked = item.status === 'completed' && isClient;
                    
                    return (
                        <div key={item.id} className={`bg-slate-900 rounded-2xl border transition-all ${item.status === 'completed' ? 'border-emerald-900/50' : isExpanded ? 'border-blue-500 shadow-blue-900/10' : 'border-slate-800'}`}>
                            <div className="p-5 flex items-start gap-4 cursor-pointer" onClick={() => toggleExpand(item.id)}>
                                <div className={`mt-1 w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${item.status === 'completed' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-500'}`}>
                                    {idx + 1}
                                </div>
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                        <h3 className={`font-bold ${item.status === 'completed' ? 'text-slate-500 line-through' : 'text-white'}`}>
                                            {item.orderText}
                                        </h3>
                                        {isLocked && <Lock size={14} className="text-slate-600"/>}
                                    </div>
                                    <div className="flex gap-2">
                                        {item.status === 'completed' ? (
                                            <span className="text-[10px] bg-emerald-900/30 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-800">검토/제출 준비 완료</span>
                                        ) : (
                                            <span className="text-[10px] bg-blue-900/30 text-blue-400 px-2 py-0.5 rounded-full border border-blue-800">작성 및 서류 필요</span>
                                        )}
                                    </div>
                                </div>
                                <div className="text-slate-600">
                                    {isExpanded ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
                                </div>
                            </div>

                            {isExpanded && (
                                <div className="p-6 border-t border-slate-800 bg-slate-950/40 rounded-b-2xl animate-fade-in">
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-xs font-black text-slate-500 uppercase mb-2 flex items-center gap-1">
                                                <FileText size={14}/> 소명 내용 및 진술
                                            </label>
                                            <textarea 
                                                className={`w-full p-4 bg-slate-900 border border-slate-700 rounded-xl text-slate-200 text-sm focus:ring-2 focus:ring-blue-500 h-32 outline-none ${isLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
                                                placeholder={isClient ? "법원의 질문에 대한 답변을 자세히 적어주세요." : "의뢰인에게 가이드를 작성하거나 답변을 검토하세요."}
                                                value={item.responseText}
                                                readOnly={isLocked}
                                                onChange={(e) => handleResponseChange(item.id, e.target.value)}
                                            />
                                        </div>
                                        
                                        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                                            <div className="flex gap-2 w-full sm:w-auto">
                                                <button disabled={isLocked} className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-bold transition-all ${isLocked ? 'opacity-30 cursor-not-allowed' : ''}`}>
                                                    <Upload size={14}/> 관련 서류 첨부
                                                </button>
                                                <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-bold transition-all">
                                                    <Eye size={14}/> 첨부파일 (0)
                                                </button>
                                            </div>
                                            <div className="flex gap-2 w-full sm:w-auto">
                                                {isLocked ? (
                                                    <div className="text-xs text-slate-500 italic flex items-center gap-1">
                                                        <Lock size={12}/> 전문가 검토 중입니다.
                                                    </div>
                                                ) : (
                                                    <>
                                                        {!isClient && item.status === 'completed' && (
                                                            <button onClick={() => handleAction(item.id, 'drafting')} className="px-4 py-2 bg-red-900/20 text-red-400 rounded-lg text-xs font-bold border border-red-900/30 hover:bg-red-900/40">반려/수정요청</button>
                                                        )}
                                                        <button onClick={() => handleAction(item.id, 'completed')} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold shadow-lg">
                                                            <CheckCircle size={16}/> 작성 완료
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const Info = ({ size, className }: { size: number, className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
);

export default CorrectionManagementPage;
