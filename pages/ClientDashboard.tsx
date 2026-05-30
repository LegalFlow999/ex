
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { fetchCaseData, fetchSettings, generateClientReport, fetchCalendarEvents } from '../services/api';
import { ComputeResponse, AppSettings, PreferredPlan, CalendarEvent } from '../types';
import { CheckCircle2, Clock, MapPin, Scale, Sparkles, User, ArrowRight, Loader2, Calendar, FileText, Smartphone, LayoutDashboard, Eye, CreditCard, AlertTriangle, History } from 'lucide-react';
import { formatKoreanCurrency, formatNumber } from '../utils';
import StatusStepper from '../components/StatusStepper';

const ClientDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [caseData, setCaseData] = useState<ComputeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [report, setReport] = useState<string>('');
  const [reportLoading, setReportLoading] = useState(false);
  const [events, setEvents] = useState<CalendarEvent[]>([]);

  useEffect(() => {
    if (user && user.role === 'client') {
      loadData((user as any).caseId);
    }
  }, [user]);

  const loadData = async (id: string) => {
    setLoading(true);
    try {
      const [response, settingsData, eventsData] = await Promise.all([
        fetchCaseData(id),
        fetchSettings(),
        fetchCalendarEvents(user?.name || '')
      ]);
      setCaseData(response);
      setSettings(settingsData);
      setEvents(eventsData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    if (!caseData) return;
    setReportLoading(true);
    try {
      const res = await generateClientReport({ caseId: caseData.caseId });
      setReport(res.reportText);
    } catch (e) {
      setReport("보고서 내용을 불러올 수 없습니다.");
    } finally {
      setReportLoading(false);
    }
  };

  if (loading || !caseData || !settings) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-slate-500">
        <Loader2 className="animate-spin mb-4" size={32} />
        <p>나의 사건 정보를 분석하고 있습니다...</p>
      </div>
    );
  }

  const bestPlan = caseData.preferred || caseData.top3[0];
  const allStatuses = [...settings.statusConfig.preContract, ...settings.statusConfig.postContract];
  const currentStatusObj = allStatuses.find(s => s.key === caseData.status);

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-24">
      {/* Welcome Header */}
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-8 rounded-3xl text-white shadow-xl shadow-blue-900/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10"><Sparkles size={120} /></div>
        <div className="relative z-10">
            <h1 className="text-3xl font-black mb-2">{caseData.client.name}님, 안녕하세요.</h1>
            <p className="text-blue-100 font-medium mb-6">의뢰하신 {caseData.caseId} 사건의 실시간 진행 현황입니다.</p>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-md border border-white/20">
                    <p className="text-[10px] uppercase font-bold text-blue-200 mb-1">현재 단계</p>
                    <p className="font-bold text-lg">{currentStatusObj?.label || '상담 진행'}</p>
                </div>
                <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-md border border-white/20">
                    <p className="text-[10px] uppercase font-bold text-blue-200 mb-1">관할 법원</p>
                    <p className="font-bold text-lg truncate">{caseData.client.court}</p>
                </div>
                <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-md border border-white/20">
                    <p className="text-[10px] uppercase font-bold text-blue-200 mb-1">총 채무액</p>
                    <p className="font-bold text-lg">{formatKoreanCurrency(caseData.base.debtTotal)}</p>
                </div>
                <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-md border border-white/20">
                    <p className="text-[10px] uppercase font-bold text-blue-200 mb-1">월 변제 예정</p>
                    <p className="font-bold text-lg">{formatKoreanCurrency(bestPlan.monthly)}</p>
                </div>
            </div>
        </div>
      </div>

      {/* Main Actions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div onClick={() => navigate(`/case/${caseData.caseId}/correction`)} className="bg-orange-600 p-6 rounded-3xl text-white shadow-lg shadow-orange-900/20 cursor-pointer hover:bg-orange-500 transition-all group">
              <div className="flex justify-between items-start mb-4">
                  <div className="p-3 bg-white/20 rounded-2xl"><AlertTriangle size={24}/></div>
                  <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform"/>
              </div>
              <h4 className="text-lg font-bold mb-1">법원 보정 대응</h4>
              <p className="text-xs text-orange-100">법원 요청 사항에 대한 답변과 서류를 제출하세요.</p>
          </div>

          <div onClick={() => navigate('/portal/documents')} className="bg-slate-900 p-6 rounded-3xl border border-slate-800 hover:border-blue-500/50 transition-all group cursor-pointer shadow-lg">
              <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-blue-900/20 rounded-2xl text-blue-400 group-hover:scale-110 transition-transform"><FileText size={24} /></div>
                  <ArrowRight size={20} className="text-slate-600 group-hover:text-white transition-all" />
              </div>
              <h4 className="text-lg font-bold text-white mb-1">서류 제출 센터</h4>
              <p className="text-xs text-slate-500">신청에 필요한 필수 서류함입니다.</p>
          </div>

          <div onClick={() => navigate('/portal/fees')} className="bg-slate-900 p-6 rounded-3xl border border-slate-800 hover:border-emerald-500/50 transition-all group cursor-pointer shadow-lg">
              <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-emerald-900/20 rounded-2xl text-emerald-400 group-hover:scale-110 transition-transform"><CreditCard size={24} /></div>
                  <ArrowRight size={20} className="text-slate-600 group-hover:text-white transition-all" />
              </div>
              <h4 className="text-lg font-bold text-white mb-1">수임료 납부 확인</h4>
              <p className="text-xs text-slate-500">납부 현황 및 무통장 입금 확인.</p>
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
             {/* Progress Infographic */}
            <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 shadow-lg">
                <h3 className="font-bold text-white mb-8 flex items-center gap-2 text-lg"><Clock size={20} className="text-blue-500"/> 전체 진행 단계</h3>
                <StatusStepper currentStatus={caseData.status} />
            </div>

            {/* AI Report Card */}
            <div className="bg-slate-900 rounded-3xl border border-slate-800 shadow-lg overflow-hidden">
                <div className="p-6 bg-slate-800/50 border-b border-slate-800 flex justify-between items-center">
                    <h3 className="font-bold text-white flex items-center gap-2 text-lg"><Sparkles className="text-indigo-400" size={20}/> AI 정밀 분석 리포트</h3>
                    {!report && (
                        <button 
                            onClick={handleGenerateReport} 
                            disabled={reportLoading}
                            className="text-xs bg-indigo-600 text-white font-bold px-4 py-2 rounded-xl hover:bg-indigo-700 transition-all flex items-center gap-1 shadow-lg shadow-indigo-900/20"
                        >
                            {reportLoading ? <Loader2 size={12} className="animate-spin"/> : <Eye size={12}/>} 리포트 열기
                        </button>
                    )}
                </div>
                <div className="p-8">
                    {reportLoading ? (
                        <div className="text-center py-12 text-slate-500"><Loader2 className="animate-spin mx-auto mb-2"/> 리포트를 분석하는 중...</div>
                    ) : report ? (
                        <div className="text-slate-300 whitespace-pre-wrap leading-relaxed font-medium">
                            {report}
                        </div>
                    ) : (
                        <div className="text-center py-12 bg-slate-950/50 rounded-2xl border border-slate-800">
                            <p className="text-slate-500 text-sm">상담 결과를 바탕으로 생성된 전용 리포트가 있습니다.<br/>위의 버튼을 눌러 확인하세요.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>

        {/* Sidebar: Event Timeline */}
        <div className="space-y-8">
            <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 shadow-lg h-full">
                <h3 className="font-bold text-white mb-6 flex items-center gap-2 text-lg"><History size={20} className="text-orange-500"/> 사건 히스토리</h3>
                <div className="space-y-6 relative before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
                    {events.length === 0 ? (
                        <p className="text-center py-12 text-slate-600 text-sm">기록된 히스토리가 없습니다.</p>
                    ) : (
                        events.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(event => (
                            <div key={event.id} className="relative pl-10">
                                <div className={`absolute left-0 top-1 w-7 h-7 rounded-full border-4 border-slate-900 flex items-center justify-center ${event.status === 'done' ? 'bg-emerald-600' : 'bg-slate-700'}`}>
                                    {event.status === 'done' ? <Check size={14} className="text-white"/> : <Clock size={12} className="text-slate-400"/>}
                                </div>
                                <div>
                                    <p className="text-xs text-slate-500 font-bold mb-0.5">{event.date}</p>
                                    <p className={`text-sm font-bold ${event.status === 'done' ? 'text-slate-400' : 'text-slate-200'}`}>{event.title}</p>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

const Check = ({ size, className }: { size: number, className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="20 6 9 17 4 12"/></svg>
);

export default ClientDashboard;
