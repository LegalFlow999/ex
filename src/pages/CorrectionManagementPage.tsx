
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchCorrectionOrder, updateCorrectionItem } from '../services/api';
import { CorrectionOrder } from '../types';
import { ArrowLeft, CheckCircle, Clock, FileText, AlertCircle, Upload, ChevronDown, ChevronUp, Save, Send } from 'lucide-react';

const CorrectionManagementPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [order, setOrder] = useState<CorrectionOrder | null>(null);
    const [loading, setLoading] = useState(true);
    const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});

    useEffect(() => {
        if (!id) return;
        const loadOrder = async () => {
            setLoading(true);
            try {
                const data = await fetchCorrectionOrder(id);
                setOrder(data);
                if (data) {
                    // Expand items that are pending or drafting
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
        loadOrder();
    }, [id]);

    const toggleExpand = (itemId: string) => {
        setExpandedItems(prev => ({ ...prev, [itemId]: !prev[itemId] }));
    };

    const handleResponseChange = (itemId: string, text: string) => {
        if (!order) return;
        setOrder({
            ...order,
            items: order.items.map(i => i.id === itemId ? { ...i, responseText: text, status: 'drafting' } : i)
        });
    };

    const handleCompleteItem = async (itemId: string) => {
        if (!order) return;
        const item = order.items.find(i => i.id === itemId);
        if (item) {
            await updateCorrectionItem(order.id, itemId, { status: 'completed', responseText: item.responseText });
            setOrder({
                ...order,
                items: order.items.map(i => i.id === itemId ? { ...i, status: 'completed' } : i)
            });
            setExpandedItems(prev => ({ ...prev, [itemId]: false })); // Collapse on completion
        }
    };

    if (loading) return <div className="text-center p-8 text-slate-400">로딩 중...</div>;

    if (!order) return (
        <div className="max-w-4xl mx-auto p-8 text-center">
            <h2 className="text-2xl font-bold text-white mb-4">등록된 보정 권고가 없습니다.</h2>
            <p className="text-slate-400 mb-8">아직 법원으로부터 송달된 보정 명령이 등록되지 않았습니다.</p>
            <button onClick={() => navigate(-1)} className="px-4 py-2 bg-slate-700 text-white rounded-lg">돌아가기</button>
        </div>
    );

    const completedCount = order.items.filter(i => i.status === 'completed').length;
    const progress = Math.round((completedCount / order.items.length) * 100);

    return (
        <div className="max-w-5xl mx-auto pb-20">
            <div className="flex items-center gap-4 mb-6">
                <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-800 rounded-full text-slate-400"><ArrowLeft size={20} /></button>
                <div>
                    <h1 className="text-3xl font-bold text-white">보정 권고 관리</h1>
                    <p className="text-slate-400 text-sm mt-1">
                        법원 송달일: {order.receivedDate} | 제출 기한: <span className="text-orange-400 font-bold">{order.dueDate}</span>
                    </p>
                </div>
                <div className="ml-auto flex gap-2">
                    <button className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700">
                        <FileText size={16} /> 원본 보기
                    </button>
                    <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-lg">
                        <Send size={16} /> 보정서 제출
                    </button>
                </div>
            </div>

            {/* Progress Bar */}
            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 mb-8">
                <div className="flex justify-between items-end mb-2">
                    <span className="text-sm font-bold text-slate-400">진행률</span>
                    <span className="text-2xl font-bold text-blue-400">{progress}%</span>
                </div>
                <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-600 rounded-full transition-all duration-500" style={{ width: `${progress}%` }}></div>
                </div>
                <div className="mt-4 flex gap-4 text-sm">
                    <div className="flex items-center gap-2 text-emerald-400"><CheckCircle size={16}/> 완료 {completedCount}건</div>
                    <div className="flex items-center gap-2 text-orange-400"><Clock size={16}/> 진행중 {order.items.length - completedCount}건</div>
                </div>
            </div>

            {/* Correction Items List */}
            <div className="space-y-4">
                {order.items.map((item, idx) => {
                    const isExpanded = expandedItems[item.id];
                    return (
                        <div key={item.id} className={`bg-slate-900 rounded-xl border transition-all ${item.status === 'completed' ? 'border-slate-800 opacity-80' : 'border-blue-900/50 shadow-md'}`}>
                            <div 
                                className="p-4 flex items-start gap-4 cursor-pointer hover:bg-slate-800/30 rounded-t-xl"
                                onClick={() => toggleExpand(item.id)}
                            >
                                <div className={`mt-1 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${item.status === 'completed' ? 'bg-emerald-900 text-emerald-400' : 'bg-blue-600 text-white'}`}>
                                    {idx + 1}
                                </div>
                                <div className="flex-1">
                                    <h3 className={`font-medium ${item.status === 'completed' ? 'text-slate-400 line-through' : 'text-white'}`}>
                                        {item.orderText}
                                    </h3>
                                </div>
                                <div className="text-slate-500">
                                    {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                </div>
                            </div>

                            {isExpanded && (
                                <div className="p-4 border-t border-slate-800 bg-slate-950/30 rounded-b-xl animate-fade-in">
                                    <div className="space-y-3">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">소명 답변 작성</label>
                                            <textarea 
                                                className="w-full p-3 bg-slate-900 border border-slate-700 rounded-lg text-slate-200 text-sm focus:ring-2 focus:ring-blue-500 h-24"
                                                placeholder="법원 명령에 대한 답변을 작성하세요."
                                                value={item.responseText}
                                                onChange={(e) => handleResponseChange(item.id, e.target.value)}
                                            />
                                        </div>
                                        
                                        <div className="flex justify-between items-center">
                                            <button className="text-xs flex items-center gap-1 text-slate-400 hover:text-white">
                                                <Upload size={14}/> 증빙 서류 첨부
                                            </button>
                                            <div className="flex gap-2">
                                                <button className="px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 rounded">임시 저장</button>
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); handleCompleteItem(item.id); }}
                                                    className="px-3 py-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold flex items-center gap-1"
                                                >
                                                    <CheckCircle size={14}/> 작성 완료
                                                </button>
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

export default CorrectionManagementPage;
