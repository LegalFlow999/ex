
import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { fetchCaseData, generateClientReport, fetchContractByCaseId, fetchRawIntake, generateStatement, fetchSettings, updateCaseStatus, updateIntake, createCalendarEvent, fetchCalendarEvents, deleteCalendarEvent } from '../services/api';
import { ComputeResponse, Contract, StatementPromptData, IntakeData, AppSettings, ConsultationLog, CalendarEvent, DebtItem } from '../types';
import { formatKoreanCurrency, formatNumber } from '../utils';
import { ArrowLeft, RefreshCw, AlertTriangle, Info, BadgeAlert, Copy, User, MapPin, Scale, Users, Sparkles, X, FileBarChart2, PenTool, CheckCircle, Clock, Edit, Feather, FileText, Calendar, Gavel, List, Plus, Loader2, XCircle, Edit2, Trash2, BookOpen, Download } from 'lucide-react';
import Top3Cards from '../components/Top3Cards';
import CallLogSection from '../components/CallLogSection';
import ComparisonChart from '../components/ComparisonChart';
import { useAuth } from '../contexts/AuthContext';
import ConfirmationModal from '../components/ConfirmationModal';

const CaseDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [data, setData] = useState<(ComputeResponse & { rawIntake: IntakeData | null }) | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [contract, setContract] = useState<Contract | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Log Editing State
  const [editingLog, setEditingLog] = useState<{ id: string; content: string } | null>(null);
  const [isSavingLog, setIsSavingLog] = useState(false);
  
  // New Log State
  const [newLogContent, setNewLogContent] = useState('');
  const [isAddingLog, setIsAddingLog] = useState(false);
  
  // Events State
  const [caseEvents, setCaseEvents] = useState<CalendarEvent[]>([]);

  // Schedule State
  const [scheduleFollowUp, setScheduleFollowUp] = useState(false);
  const [followUp, setFollowUp] = useState({
    date: new Date().toISOString().split('T')[0],
    time: '10:00',
    title: ''
  });
  const [isScheduling, setIsScheduling] = useState(false);

  // Report State
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [generatedReport, setGeneratedReport] = useState('');

  // AI Statement State
  const [statementModalOpen, setStatementModalOpen] = useState(false);
  const [statementLoading, setStatementLoading] = useState(false);
  const [generatedStatement, setGeneratedStatement] = useState('');
  const [statementInputs, setStatementInputs] = useState({ debtReason: '', background: '' });

  // Modal State
  const [modalState, setModalState] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    isDestructive: false,
    confirmText: '확인'
  });

  const closeModal = () => setModalState({ ...modalState, isOpen: false });

  useEffect(() => {
    const loadData = async () => {
      if (!id || !currentUser) return;
      setLoading(true);
      setError(null);
      try {
        const [response, settingsResponse, allEvents] = await Promise.all([
            fetchCaseData(id),
            fetchSettings(),
            fetchCalendarEvents(currentUser.id)
        ]);
        
        setData(response);
        setSettings(settingsResponse);

        if (response?.client?.name) {
          const filteredEvents = allEvents.filter(event => event.clientName === response.client.name);
          setCaseEvents(filteredEvents);
        }

        const contractData = await fetchContractByCaseId(id);
        setContract(contractData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id, currentUser]);

  const handleStatusChange = async (newStatus: string) => {
      if (!data || !id) return;
      
      const oldStatus = data.status;
      // Optimistically update the UI
      setData({ ...data, status: newStatus });

      try {
          const success = await updateCaseStatus(id, newStatus);
          if (!success) throw new Error('API returned false');
          console.log(`Status updated to ${newStatus}`);
      } catch(e) {
          console.error("Failed to update status", e);
          // Revert on failure
          setData({ ...data, status: oldStatus });
          alert('상태 업데이트에 실패했습니다.');
      }
  };
  
  const handleCancelConsultation = (eventToCancel: CalendarEvent) => {
    setModalState({
      isOpen: true,
      title: '상담 취소 확인',
      message: `'${eventToCancel.title}' 상담을 취소하시겠습니까? 이 작업은 되돌릴 수 없습니다.`,
      onConfirm: async () => {
        closeModal();
        
        const originalEvents = caseEvents;
        setCaseEvents(prevEvents => prevEvents.filter(e => e.id !== eventToCancel.id));

        try {
          await handleStatusChange('client_cancelled');
          const success = await deleteCalendarEvent(eventToCancel.id);
          if (!success) {
            throw new Error('Failed to delete calendar event.');
          }
          alert('상담이 취소되었습니다.');
        } catch (error) {
          console.error("Error cancelling consultation:", error);
          alert('상담 취소에 실패했습니다.');
          setCaseEvents(originalEvents);
        }
      },
      isDestructive: true,
      confirmText: '상담 취소'
    });
  };

  const handleGenerateReport = async () => {
    if (!data) return;
    setReportModalOpen(true);
    if (generatedReport) return; 
    
    setReportLoading(true);
    try {
      const res = await generateClientReport({ caseId: data.caseId });
      setGeneratedReport(res.reportText);
    } catch (e) {
      setGeneratedReport("보고서 생성 중 오류가 발생했습니다.");
    } finally {
      setReportLoading(false);
    }
  };
  
  const handleGenerateStatement = async () => {
    if (!data || !statementInputs.debtReason || !statementInputs.background) {
      alert("핵심 내용을 모두 입력해주세요.");
      return;
    }
    setStatementLoading(true);
    try {
      const promptData: StatementPromptData = {
        caseId: data.caseId,
        debtReason: statementInputs.debtReason,
        background: statementInputs.background
      };
      const result = await generateStatement(promptData);
      setGeneratedStatement(result);
    } catch (e) {
      setGeneratedStatement("진술서 생성 중 오류가 발생했습니다: " + (e as Error).message);
    } finally {
      setStatementLoading(false);
    }
  };

  const handleEditInfo = () => {
    if (!id || !data?.rawIntake) {
      alert("수정할 데이터를 찾을 수 없습니다.");
      return;
    }
    // Pass the current, in-memory `rawIntake` data which includes the latest updates.
    navigate('/intake', { state: { editMode: true, initialData: data.rawIntake, caseId: id } });
  };
  
  const handleContractAction = () => {
    if (id) {
      navigate(`/case/${id}/contract`);
    }
  };

  const handleRequestFiling = () => {
    if (!id) return;
    navigate(`/case/${id}/filing-prep`);
  };

  const handleAddLog = async () => {
    if (!newLogContent.trim() || !currentUser || !data?.rawIntake || !id) return;
    setIsAddingLog(true);

    const newLog: ConsultationLog = {
        id: `log-${Date.now()}`,
        date: new Date().toISOString(),
        consultantId: currentUser.id,
        consultantName: currentUser.name,
        content: newLogContent.trim(),
    };
    
    // Ensure consultationLogs is an array before spreading
    const existingLogs = Array.isArray(data.rawIntake.consultationLogs) ? data.rawIntake.consultationLogs : [];

    const updatedRawIntake: IntakeData = {
        ...data.rawIntake,
        consultationLogs: [newLog, ...existingLogs],
    };

    try {
        const result = await updateIntake(id, updatedRawIntake);
        if (result.success) {
            setData(prevData => prevData ? ({
                ...prevData,
                rawIntake: updatedRawIntake
            }) : null);
            setNewLogContent('');
        } else {
            throw new Error('Failed to save log.');
        }
    } catch (error) {
        console.error("Error adding log:", error);
        alert("상담 기록 추가에 실패했습니다.");
    } finally {
        setIsAddingLog(false);
    }
  };

  const handleSaveLog = async () => {
    if (!editingLog || !data?.rawIntake || !id) return;
    setIsSavingLog(true);

    const updatedLogs = data.rawIntake.consultationLogs.map(log => 
        log.id === editingLog.id ? { ...log, content: editingLog.content } : log
    );

    const updatedRawIntake: IntakeData = {
        ...data.rawIntake,
        consultationLogs: updatedLogs,
    };

    try {
        const result = await updateIntake(id, updatedRawIntake);
        if (result.success) {
            setData(prev => prev ? { ...prev, rawIntake: updatedRawIntake } : null);
            setEditingLog(null);
        } else { throw new Error('Failed to save log.'); }
    } catch (error) {
        console.error("Error saving log:", error);
        alert("상담 기록 저장에 실패했습니다.");
    } finally {
        setIsSavingLog(false);
    }
  };

  const handleDeleteLog = (logId: string) => {
    setModalState({
        isOpen: true,
        title: '상담 기록 삭제',
        message: '이 상담 기록을 정말로 삭제하시겠습니까?',
        onConfirm: async () => {
            if (!data?.rawIntake || !id) return;
            
            const originalData = data;
            const updatedLogs = data.rawIntake.consultationLogs.filter(log => log.id !== logId);
            
            const updatedRawIntake: IntakeData = { ...data.rawIntake, consultationLogs: updatedLogs };
            setData(prev => prev ? { ...prev, rawIntake: updatedRawIntake } : null);
            closeModal();

            try {
                const result = await updateIntake(id, updatedRawIntake);
                if (!result.success) { throw new Error('Failed to delete log.'); }
            } catch (error) {
                console.error("Error deleting log:", error);
                alert("상담 기록 삭제에 실패했습니다.");
                setData(originalData); 
            }
        },
        isDestructive: true,
        confirmText: '삭제'
    });
  };

  const handleScheduleNow = async () => {
    if (!currentUser || !followUp.date || !data?.client.name) {
        alert('날짜와 일정 제목을 입력해주세요.');
        return;
    }

    setIsScheduling(true);
    try {
        const newEvent: CalendarEvent = {
            id: `evt-casedetail-${Date.now()}`,
            ownerId: currentUser.id,
            ownerName: currentUser.name,
            title: followUp.title || `${data.client.name}님 후속상담`,
            date: followUp.date,
            time: followUp.time,
            type: 'consult',
            clientName: data.client.name,
            status: 'pending'
        };
        const success = await createCalendarEvent(newEvent);
        if (success) {
            alert('일정이 예약되었습니다. 대시보드 및 캘린더에서 확인하세요.');
            setCaseEvents(prev => [...prev, newEvent]);
            setScheduleFollowUp(false);
            setFollowUp({
                date: new Date().toISOString().split('T')[0],
                time: '10:00',
                title: ''
            });
        } else {
            throw new Error('API returned false');
        }
    } catch (error) {
        alert('일정 예약에 실패했습니다.');
        console.error(error);
    } finally {
        setIsScheduling(false);
    }
  };
  
  const handleExportCsv = () => {
    if (!data?.rawIntake?.debts) {
        alert('채무 정보가 없어 CSV 파일을 생성할 수 없습니다.');
        return;
    }

    const headers = ['채권자명', '우편번호', '주소', '전화번호', '팩스번호', '원금', '발생일자'];
    const rows = (data.rawIntake.debts as DebtItem[]).map(debt => { // Explicit type assertion
        let phone = debt.phone || '';
        // '15' 또는 '16'으로 시작하는 전국대표번호 국번을 '02'로 변경
        if (phone.startsWith('15') || phone.startsWith('16')) {
            phone = '02-' + phone.replace(/-/g, '');
        }

        return [
            `"${debt.creditor.replace(/"/g, '""')}"`,
            debt.postalCode || '',
            `"${(debt.address || '').replace(/"/g, '""')}"`,
            phone,
            debt.fax || '',
            debt.principal,
            debt.issuanceDate || ''
        ].join(',');
    });

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" // UTF-8 BOM for Excel
        + headers.join(',') + '\n' 
        + rows.join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${data.client.name}_채권자목록.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const sortedLogs = useMemo(() => {
    if (!data?.rawIntake?.consultationLogs || !Array.isArray(data.rawIntake.consultationLogs)) return [];
    return [...data.rawIntake.consultationLogs].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [data?.rawIntake?.consultationLogs]);

  const timelineItems = useMemo(() => {
    const logs = (sortedLogs || []).map(log => ({
        date: new Date(log.date),
        type: 'log' as const,
        data: log,
        id: `log-${log.id}`
    }));
    const events = (caseEvents || []).map(event => ({
        date: new Date(`${event.date}T${event.time || '00:00:00'}`),
        type: 'event' as const,
        data: event,
        id: `event-${event.id}`
    }));

    const combined = [...logs, ...events];
    combined.sort((a, b) => b.date.getTime() - a.date.getTime());
    return combined;
  }, [sortedLogs, caseEvents]);

  const getSeverityStyle = (severity: string) => {
    switch (severity) {
      case 'warn': return 'bg-orange-950/30 border-orange-800 text-orange-200';
      case 'error': return 'bg-red-950/30 border-red-800 text-red-200';
      default: return 'bg-blue-950/30 border-blue-800 text-blue-200';
    }
  };

  const renderContractButton = () => {
    const status = contract?.status;
    
    if (status === 'completed' || status === 'signed') {
      return (
        <button onClick={handleContractAction} className="flex items-center gap-2 px-3 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium border border-emerald-500 shadow-lg hover:bg-emerald-700">
          <CheckCircle size={16} /> 계약 완료
        </button>
      );
    }
    if (status === 'sent' || status === 'viewed') {
       return (
        <button onClick={handleContractAction} className="flex items-center gap-2 px-3 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 shadow-lg">
          <Clock size={16} /> 진행중 계약
        </button>
      );
    }
     // Includes draft and no contract
    return (
      <button onClick={handleContractAction} className="flex items-center gap-2 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-700">
        <PenTool size={16} /> 계약 관리
      </button>
    );
  };

  const { baseLivingCostForDisplay, extraLivingCostsForDisplay } = useMemo(() => {
    if (!data?.rawIntake || !settings) {
        return { baseLivingCostForDisplay: 0, extraLivingCostsForDisplay: 0 };
    }

    const rawIntake = data.rawIntake;
    const applyYear = rawIntake.applyYear || new Date().getFullYear();
    const yearPolicy = settings.yearlyPolicies[applyYear];

    if (!yearPolicy) {
        return { baseLivingCostForDisplay: 0, extraLivingCostsForDisplay: 0 };
    }

    if (rawIntake.monthlyLivingCost > 0) {
        const base = rawIntake.monthlyLivingCost;
        const extra = data.base.living - base;
        return { baseLivingCostForDisplay: base, extraLivingCostsForDisplay: Math.max(0, extra) };
    }

    const householdSize = 1 + data.client.dependents;
    const medianIncomeValues = yearPolicy.medianIncome.values;
    let baseMedianIncome: number;

    if (householdSize > 6) {
        baseMedianIncome = medianIncomeValues[6] + (householdSize - 6) * yearPolicy.medianIncome.incrementOver7;
    } else if (householdSize % 1 !== 0) {
        const lowerSize = Math.floor(householdSize);
        const upperSize = Math.ceil(householdSize);
        const lowerIncome = medianIncomeValues[lowerSize] || 0;
        const upperIncome = medianIncomeValues[upperSize] || 0;
        const fraction = householdSize - lowerSize;
        baseMedianIncome = lowerIncome + (upperIncome - lowerIncome) * fraction;
    } else {
        baseMedianIncome = medianIncomeValues[householdSize] || 0;
    }

    const autoBaseLivingCost = Math.round(baseMedianIncome * 0.6);
    const autoExtraLivingCosts = data.base.living - autoBaseLivingCost;

    return { 
        baseLivingCostForDisplay: autoBaseLivingCost, 
        extraLivingCostsForDisplay: Math.max(0, autoExtraLivingCosts) 
    };

  }, [data, settings]);

  if (loading || !data || !settings) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <RefreshCw className="animate-spin text-blue-500 mb-4" size={32} />
        <p className="text-slate-500">데이터를 분석하고 있습니다...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="mx-auto text-red-500 mb-4" size={48} />
        <h2 className="text-xl font-bold text-white">오류가 발생했습니다</h2>
        <p className="text-slate-400 mt-2">{error || "데이터를 불러올 수 없습니다."}</p>
        <Link to="/" className="inline-block mt-6 text-blue-400 hover:text-blue-300 hover:underline">
          대시보드로 돌아가기
        </Link>
      </div>
    );
  }

  const rawIntake = data.rawIntake;
  const debtCount = rawIntake?.debts?.length || 0;
  const nonExemptAssetCount = rawIntake?.assets?.filter(a => !a.isExempt).length || 0;

  // Status Helpers
  const statusConfig = settings.statusConfig;
  const allStatuses = [...statusConfig.preContract, ...statusConfig.postContract];
  const currentStatusObj = allStatuses.find(s => s.key === data.status) || { label: data.status, color: 'bg-slate-500' };

  return (
    <div className="max-w-7xl mx-auto space-y-8 relative pb-20">
      {/* Header & Nav */}
      <div>
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
          <div className="flex items-center gap-4">
            <Link to="/" className="p-2 hover:bg-slate-800 rounded-full transition-colors self-start md:self-center">
              <ArrowLeft size={20} className="text-slate-400" />
            </Link>
            <div>
              <div className="flex items-baseline gap-3 mb-1">
                 <h1 className="text-3xl font-bold text-white tracking-tight">{data.client.name}</h1>
                 <span className="text-xl text-slate-400 font-medium">만 {data.client.age}세</span>
              </div>
              
              <div className="flex items-center gap-4 text-sm text-slate-500">
                 <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-xs text-slate-300">
                   {data.caseId}
                 </span>
                 {data.allow2435 && (
                  <span className="px-2.5 py-0.5 bg-purple-900/50 text-purple-300 border border-purple-700 text-xs rounded-full font-bold">
                    24개월 특례 대상
                  </span>
                 )}
                 <span className="hidden md:inline">• 데이터 기준: {data.rawIntake?.applyYear || 2025}년 정책</span>
              </div>
              <div className="flex items-center gap-4 mt-2">
                {data.rawIntake?.consultDate && (
                    <span className="flex items-center gap-1 text-sm text-slate-500">
                        <Calendar size={14} /> 상담일: {data.rawIntake.consultDate}
                    </span>
                 )}
              </div>
            </div>
          </div>
          
          <div className="flex flex-col gap-3 items-start md:items-end">
            <div className="flex flex-wrap gap-3 items-center justify-start md:justify-end">
                <div className="relative group">
                    <button className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold text-white shadow-lg ${currentStatusObj.color}`}>
                        <List size={16} /> {currentStatusObj.label}
                    </button>
                    <div className="absolute right-0 top-full mt-2 w-56 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 overflow-hidden">
                        <div className="p-2 bg-slate-950 text-xs font-bold text-slate-500 uppercase">수임계약 전</div>
                        {statusConfig.preContract.map(s => (
                            <button key={s.key} onClick={() => handleStatusChange(s.key)} className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${s.color}`}></span> {s.label}
                            </button>
                        ))}
                        <div className="p-2 bg-slate-950 text-xs font-bold text-slate-500 uppercase border-t border-slate-800">수임계약 후</div>
                        {statusConfig.postContract.map(s => (
                            <button key={s.key} onClick={() => handleStatusChange(s.key)} className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${s.color}`}></span> {s.label}
                            </button>
                        ))}
                    </div>
                </div>
                <button onClick={handleEditInfo} className="flex items-center gap-2 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-700 transition-colors">
                  <Edit size={16} /> 정보 수정
                </button>
                {renderContractButton()}
                <button 
                  onClick={() => navigate(`/case/${id}/correction`)}
                  className="flex items-center gap-2 px-3 py-2 bg-slate-800 text-slate-300 rounded-lg text-sm font-medium hover:bg-slate-700 transition-colors border border-slate-700"
                >
                  <BookOpen size={16} className="text-orange-400" /> 보정 관리
                </button>
                <button onClick={handleRequestFiling} className="flex items-center gap-2 px-3 py-2 bg-indigo-900/50 text-indigo-300 border border-indigo-700 rounded-lg text-sm font-medium hover:bg-indigo-900/80 transition-colors shadow-sm">
                  <Gavel size={16} /> 법원 접수 요청
                </button>
            </div>
            <div className="flex flex-wrap gap-3 items-center justify-start md:justify-end">
              <button onClick={handleExportCsv} className="flex items-center gap-2 px-3 py-2 bg-slate-800 text-slate-300 rounded-lg text-sm font-medium hover:bg-slate-700 transition-colors border border-slate-700">
                <Download size={16} /> 전자소송 CSV
              </button>
              <button onClick={() => navigate(`/case/${id}/debt-certificate`)} className="flex items-center gap-2 px-3 py-2 bg-slate-800 text-slate-300 rounded-lg text-sm font-medium hover:bg-slate-700 transition-colors border border-slate-700">
                <FileText size={16} /> 부채증명서 발급
              </button>
              <button onClick={() => setStatementModalOpen(true)} className="flex items-center gap-2 px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-900/20">
                <Feather size={16} /> AI 진술서 작성
              </button>
              <button onClick={handleGenerateReport} className="flex items-center gap-2 px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-900/20">
                <Sparkles size={16} /> AI 보고서
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 0. Client Info Summary */}
      {data.client && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
           <div className="bg-slate-900 p-5 rounded-xl border border-slate-800">
            <div className="flex items-center gap-2 mb-2">
              <User size={16} className="text-slate-500" />
              <p className="text-xs text-slate-500 font-bold uppercase tracking-wide">월 평균 소득</p>
            </div>
            <p className="text-lg font-bold text-white">{formatKoreanCurrency(data.client.monthlyIncome)}</p>
          </div>
          <div className="bg-slate-900 p-5 rounded-xl border border-slate-800">
            <div className="flex items-center gap-2 mb-2">
              <Users size={16} className="text-slate-500" />
              <p className="text-xs text-slate-500 font-bold uppercase tracking-wide">부양가족 수</p>
            </div>
            <p className="text-lg font-bold text-white">{data.client.dependents}명</p>
          </div>
          <div className="bg-slate-900 p-5 rounded-xl border border-slate-800">
            <div className="flex items-center gap-2 mb-2">
              <Scale size={16} className="text-slate-500" />
              <p className="text-xs text-slate-500 font-bold uppercase tracking-wide">관할 법원</p>
            </div>
            <p className="text-lg font-bold text-white truncate">{data.client.court}</p>
          </div>
           <div className="bg-slate-900 p-5 rounded-xl border border-slate-800">
            <div className="flex items-center gap-2 mb-2">
              <MapPin size={16} className="text-slate-500" />
              <p className="text-xs text-slate-500 font-bold uppercase tracking-wide">거주 지역</p>
            </div>
            <p className="text-lg font-bold text-white truncate">{data.client.residence || '-'}</p>
          </div>
        </div>
      )}

      {/* Main Grid: Financial Info + Comparison Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 1. Base Info Cards (2/3 width) */}
        <div className="lg:col-span-2 grid grid-cols-2 gap-4">
          <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-sm hover:border-slate-700 transition-colors">
            <p className="text-xs text-slate-500 font-bold uppercase tracking-wide">총 가용소득</p>
            <p className="text-2xl font-bold text-white mt-2">{formatKoreanCurrency(data.base.disposable)}</p>
            <p className="text-xs text-slate-500 mt-1 truncate" title={`월 순소득 ${formatKoreanCurrency(data.client.monthlyIncome)} - 총 생계비 ${formatKoreanCurrency(data.base.living)}`}>
              월 순소득 {formatKoreanCurrency(data.client.monthlyIncome)} - 총 생계비 {formatKoreanCurrency(data.base.living)}
            </p>
          </div>
          <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-sm hover:border-slate-700 transition-colors">
            <p className="text-xs text-slate-500 font-bold uppercase tracking-wide">생계비 총액</p>
            <p className="text-2xl font-bold text-white mt-2">{formatKoreanCurrency(data.base.living)}</p>
            <p className="text-xs text-slate-500 mt-1 truncate" title={`기본생계비 ${formatKoreanCurrency(baseLivingCostForDisplay)} + 추가생계비 ${formatKoreanCurrency(extraLivingCostsForDisplay)}`}>
              기본생계비 {formatKoreanCurrency(baseLivingCostForDisplay)} + 추가생계비 {formatKoreanCurrency(extraLivingCostsForDisplay)}
            </p>
          </div>
          <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-sm hover:border-slate-700 transition-colors">
            <p className="text-xs text-slate-500 font-bold uppercase tracking-wide">총 신용대출</p>
            <p className="text-2xl font-bold text-red-400 mt-2">{formatKoreanCurrency(data.base.debtTotal)}</p>
            <p className="text-xs text-slate-500 mt-1 truncate">총 {debtCount}개 채무 합산</p>
          </div>
          <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-sm hover:border-slate-700 transition-colors">
            <p className="text-xs text-slate-500 font-bold uppercase tracking-wide">총 청산가치</p>
            <p className="text-2xl font-bold text-emerald-400 mt-2">{formatKoreanCurrency(data.base.liq)}</p>
            <p className="text-xs text-slate-500 mt-1 truncate">총 {nonExemptAssetCount}개 자산 합산 (면제 재산 제외)</p>
          </div>
        </div>

        {/* 2. Comparison Chart (1/3 width) */}
        <div className="lg:col-span-1">
          <ComparisonChart 
            debtTotal={data.base.debtTotal} 
            liquidationValue={data.base.liq} 
            totalRepayment={(data.preferred || data.top3[0]).total} 
          />
        </div>
      </div>

      {/* 3. Alerts Section */}
      {data.alerts.length > 0 && (
        <div className="space-y-3">
          {data.alerts.map((alert, idx) => (
            <div key={idx} className={`flex items-start gap-3 p-4 rounded-lg border ${getSeverityStyle(alert.severity)}`}>
              {alert.severity === 'warn' ? <AlertTriangle className="shrink-0 w-5 h-5" /> : <Info className="shrink-0 w-5 h-5" />}
              <div>
                <p className="font-bold text-sm">{alert.type === 'excess' ? '과다변제 주의' : alert.type === 'insurance' ? '보험료 조정 권고' : '알림'}</p>
                <p className="text-sm mt-1 opacity-90">{alert.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. Top 3 Recommendation Cards */}
      <section>
        <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <BadgeAlert className="text-blue-500" />
          최적 변제계획 제안 (Top 3)
        </h2>
        <Top3Cards items={data.top3} preferredM={data.preferred?.m} />
      </section>

      {/* 5. Full Table */}
      <section className="bg-slate-900 rounded-xl shadow-sm border border-slate-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center">
          <h3 className="font-bold text-slate-200 flex items-center gap-2">
            <FileBarChart2 size={18} className="text-slate-500" />
            월 변제금 상세 시뮬레이션
          </h3>
          <span className="text-xs text-slate-500">24~60개월 전수 스캔</span>
        </div>
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-950 text-slate-500 font-medium border-b border-slate-800">
              <tr>
                <th className="px-6 py-3">기간</th>
                <th className="px-6 py-3">월 변제금</th>
                <th className="px-6 py-3">총 변제금</th>
                <th className="px-6 py-3">생계비 감액률</th>
                <th className="px-6 py-3">비고</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {(data.rows && data.rows.length > 0 ? data.rows : data.top3).map((row, idx) => {
                const isPreferred = row.m === data.preferred?.m;
                return (
                  <tr key={idx} className={`hover:bg-slate-800/50 transition-colors ${isPreferred ? 'bg-blue-900/10' : ''}`}>
                    <td className="px-6 py-4 font-medium text-slate-300">{row.m}개월</td>
                    <td className="px-6 py-4 font-bold text-white">{formatNumber(row.monthly)}원</td>
                    <td className="px-6 py-4 text-slate-400">{formatKoreanCurrency(row.total)}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${row.needCutPct > 0.1 ? 'bg-red-900/50 text-red-300' : 'bg-emerald-900/50 text-emerald-300'}`}>
                        {(row.needCutPct * 100).toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500">
                      {row.mode} {isPreferred && '(추천)'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Consultation Log Section */}
      <section className="bg-slate-900 rounded-xl shadow-sm border border-slate-800">
        <div className="p-5 border-b border-slate-800">
            <h3 className="font-bold text-slate-200 flex items-center gap-2">
                <List className="w-5 h-5 text-blue-500" />
                상담 및 일정 타임라인
            </h3>
        </div>
        <div className="p-5 space-y-4">
            <div>
                <textarea 
                    className="w-full p-3 bg-slate-950 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-600 focus:ring-2 focus:ring-blue-500 h-24"
                    placeholder="새로운 상담 내용을 입력하세요..."
                    value={newLogContent}
                    onChange={e => setNewLogContent(e.target.value)}
                    disabled={isAddingLog}
                />
                <div className="flex justify-end mt-2">
                    <button 
                        onClick={handleAddLog} 
                        disabled={isAddingLog || !newLogContent.trim()} 
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold disabled:opacity-50 transition-colors"
                    >
                        {isAddingLog ? <Loader2 className="animate-spin" size={16} /> : <Plus size={16} />} 
                        기록 추가
                    </button>
                </div>
            </div>

            <div className="max-h-96 overflow-y-auto custom-scrollbar pr-2 space-y-3 pt-4 border-t border-slate-800">
                {timelineItems.length > 0 ? (
                    timelineItems.map(item => {
                        if (item.type === 'log') {
                            const log = item.data as ConsultationLog;
                            return (
                                <div key={item.id} className="bg-slate-950 p-3 rounded-lg border border-slate-800/50">
                                  {editingLog?.id === log.id ? (
                                    <div className="space-y-2">
                                      <textarea
                                        value={editingLog.content}
                                        onChange={(e) => setEditingLog({ ...editingLog, content: e.target.value })}
                                        className="w-full p-2 bg-slate-950 border border-slate-700 rounded-lg text-slate-200"
                                        rows={4}
                                      />
                                      <div className="flex justify-end gap-2">
                                        <button onClick={() => setEditingLog(null)} className="px-3 py-1 text-xs bg-slate-700 hover:bg-slate-600 rounded">취소</button>
                                        <button onClick={handleSaveLog} disabled={isSavingLog} className="px-3 py-1 text-xs bg-blue-600 hover:bg-blue-700 rounded disabled:opacity-50 flex items-center gap-1">
                                          {isSavingLog && <Loader2 size={12} className="animate-spin" />} 저장
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <>
                                      <div className="flex justify-between items-start mb-2">
                                          <div className="text-xs">
                                              <span className="font-bold text-slate-400">{log.consultantName}</span>
                                              <span className="text-slate-500 ml-2">{new Date(log.date).toLocaleString('ko-KR')}</span>
                                          </div>
                                          <div className="flex gap-2">
                                              <button onClick={() => setEditingLog({ id: log.id, content: log.content })} className="text-slate-500 hover:text-blue-400"><Edit2 size={14} /></button>
                                              <button onClick={() => handleDeleteLog(log.id)} className="text-slate-500 hover:text-red-400"><Trash2 size={14} /></button>
                                          </div>
                                      </div>
                                      <p className="text-sm text-slate-300 whitespace-pre-wrap">{log.content}</p>
                                    </>
                                  )}
                                </div>
                            );
                        } else {
                            const event = item.data as CalendarEvent;
                            const eventDate = new Date(event.date);
                            const today = new Date();
                            today.setHours(0,0,0,0);
                            const isUpcoming = eventDate >= today;
                            return (
                                <div key={item.id} className={`p-3 rounded-lg border ${isUpcoming ? 'bg-blue-950/50 border-blue-800/60' : 'bg-slate-950/50 border-slate-800/50 opacity-70'}`}>
                                    <div className="flex justify-between items-start mb-2">
                                      <div>
                                        <span className={`font-bold flex items-center gap-2 text-xs ${isUpcoming ? 'text-blue-400' : 'text-slate-400'}`}>
                                            <Calendar size={14}/>
                                            {isUpcoming ? '예정된 상담' : '지난 상담'}
                                        </span>
                                        <p className="text-sm text-slate-300 font-semibold mt-2">{event.title}</p>
                                      </div>
                                      <div className="text-right">
                                        <span className="text-xs text-slate-500">{new Date(item.date).toLocaleString('ko-KR')}</span>
                                        {isUpcoming && (
                                            <div className="mt-4">
                                                <button onClick={() => handleCancelConsultation(event)} className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 hover:underline">
                                                    <XCircle size={14} /> 상담 취소
                                                </button>
                                            </div>
                                        )}
                                      </div>
                                    </div>
                                </div>
                            );
                        }
                    })
                ) : (
                    <p className="text-sm text-slate-500 text-center py-8">상담 기록 및 예약된 일정이 없습니다.</p>
                )}
            </div>
        </div>
      </section>

      {/* Schedule Follow-up Section */}
      <section className="bg-slate-900 rounded-xl shadow-sm border border-slate-800">
        <div className="p-5">
            <label className="flex items-center gap-3 cursor-pointer">
                <input
                    type="checkbox"
                    checked={scheduleFollowUp}
                    onChange={e => setScheduleFollowUp(e.target.checked)}
                    className="w-5 h-5 rounded text-blue-500 bg-slate-800 border-slate-700 focus:ring-blue-500"
                />
                <h3 className="font-bold text-slate-200 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-orange-500" />
                    다음 상담 일정 예약
                </h3>
            </label>
            {scheduleFollowUp && (
                <div className="mt-4 p-4 bg-slate-950 rounded-lg border border-slate-700 animate-fade-in space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-1">예약일</label>
                            <input type="date" className="w-full p-3 bg-slate-950 border border-slate-700 rounded-lg text-slate-200" value={followUp.date} onChange={e => setFollowUp({ ...followUp, date: e.target.value })} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-1">예약 시간</label>
                            <input type="time" className="w-full p-3 bg-slate-950 border border-slate-700 rounded-lg text-slate-200" value={followUp.time} onChange={e => setFollowUp({ ...followUp, time: e.target.value })} />
                        </div>
                        <div className="md:col-span-3">
                            <label className="block text-sm font-medium text-slate-400 mb-1">일정 제목</label>
                            <input type="text" className="w-full p-3 bg-slate-950 border border-slate-700 rounded-lg text-slate-200" value={followUp.title} placeholder={`${data.client.name}님 후속상담`} onChange={e => setFollowUp({ ...followUp, title: e.target.value })} />
                        </div>
                    </div>
                    <div className="flex justify-end pt-2 border-t border-slate-800">
                        <button 
                            onClick={handleScheduleNow} 
                            disabled={isScheduling || !followUp.date}
                            className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 transition-all disabled:opacity-50 flex items-center gap-2"
                        >
                            {isScheduling ? <Loader2 className="animate-spin" size={16} /> : <Calendar size={16} />}
                            예약하기
                        </button>
                    </div>
                </div>
            )}
        </div>
      </section>

      {/* 6. Call Logs */}
      <CallLogSection caseId={data.caseId} />

      {/* Report Modal */}
      {reportModalOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-slate-900 w-full max-w-2xl h-[80vh] rounded-2xl shadow-2xl border border-slate-700 flex flex-col">
            <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-800 rounded-t-2xl">
              <h3 className="font-bold text-lg text-white flex items-center gap-2">
                <Sparkles className="text-indigo-400" size={20} />
                AI 상담 보고서
              </h3>
              <button onClick={() => setReportModalOpen(false)} className="p-2 hover:bg-slate-700 rounded-full text-slate-400 hover:text-white">
                <X size={20} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
              {reportLoading ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500">
                  <Sparkles className="animate-spin text-indigo-500 mb-4" size={40} />
                  <p className="text-lg font-medium text-slate-300">Gemini가 분석 중입니다...</p>
                  <p className="text-sm mt-2 text-slate-500">고객 재정 데이터를 기반으로 최적의 리포트를 생성합니다.</p>
                </div>
              ) : (
                <div className="prose prose-invert prose-sm max-w-none text-slate-300 whitespace-pre-wrap font-sans">
                  {generatedReport}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-700 bg-slate-800 rounded-b-2xl flex justify-end gap-3">
              <button 
                onClick={() => setReportModalOpen(false)}
                className="px-4 py-2 text-slate-400 font-medium hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
              >
                닫기
              </button>
              <button 
                onClick={() => {
                    navigator.clipboard.writeText(generatedReport);
                    alert("보고서 내용이 복사되었습니다.");
                }}
                className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 shadow-lg flex items-center gap-2"
                disabled={reportLoading}
              >
                <Copy size={16} /> 전체 복사
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Statement Modal */}
      {statementModalOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-slate-900 w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-700 flex flex-col">
            <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-800 rounded-t-2xl">
              <h3 className="font-bold text-lg text-white flex items-center gap-2">
                <Feather className="text-indigo-400" size={20} /> AI 진술서 작성
              </h3>
              <button onClick={() => setStatementModalOpen(false)} className="p-2 hover:bg-slate-700 rounded-full text-slate-400 hover:text-white">
                <X size={20} />
              </button>
            </div>
            
            <div className="overflow-y-auto p-6 custom-scrollbar grid grid-cols-1 md:grid-cols-2 gap-6 max-h-[80vh]">
              {/* Inputs */}
              <div className="space-y-4">
                <h4 className="font-bold text-slate-300">진술서 작성을 위한 핵심 내용을 입력하세요.</h4>
                <div>
                  <label className="text-sm font-medium text-slate-400 mb-1 block">채무 증대 경위 (키워드)</label>
                  <textarea 
                    className="w-full h-32 p-3 bg-slate-950 border border-slate-700 rounded-lg text-slate-200 text-sm"
                    placeholder="예: 사업 실패, 실직, 의료비 지출, 보증 문제 등"
                    value={statementInputs.debtReason}
                    onChange={e => setStatementInputs({...statementInputs, debtReason: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-400 mb-1 block">성장 과정 및 현재 상황</label>
                  <textarea 
                    className="w-full h-32 p-3 bg-slate-950 border border-slate-700 rounded-lg text-slate-200 text-sm"
                    placeholder="예: 어려운 가정 환경, 성실하게 살아왔음, 현재 일용직으로 생계 유지, 부양가족 등"
                    value={statementInputs.background}
                    onChange={e => setStatementInputs({...statementInputs, background: e.target.value})}
                  />
                </div>
                <button
                  onClick={handleGenerateStatement}
                  disabled={statementLoading}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-lg flex items-center justify-center gap-2"
                >
                  {statementLoading ? <Sparkles className="animate-spin" /> : <Sparkles />}
                  생성하기
                </button>
              </div>

              {/* Output */}
              <div className="bg-slate-950 p-4 rounded-lg border border-slate-700 min-h-[300px] flex flex-col">
                {statementLoading ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
                    <Sparkles className="animate-spin text-indigo-500 mb-4" size={32} />
                    <p>Gemini가 진술서를 작성 중입니다...</p>
                  </div>
                ) : generatedStatement ? (
                  <textarea 
                    readOnly 
                    className="w-full h-full flex-1 bg-transparent text-slate-300 text-sm leading-relaxed outline-none resize-none"
                    value={generatedStatement}
                  />
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-600 text-center">
                    <Feather className="mb-3" />
                    <p>내용 입력 후 '생성하기'를 누르면<br/>AI가 진술서 초안을 작성합니다.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-slate-700 bg-slate-800 rounded-b-2xl flex justify-end gap-3">
              <button 
                onClick={() => setStatementModalOpen(false)}
                className="px-4 py-2 text-slate-400 font-medium hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
              >
                닫기
              </button>
              <button 
                onClick={() => {
                    navigator.clipboard.writeText(generatedStatement);
                    alert("진술서 내용이 복사되었습니다.");
                }}
                className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-lg flex items-center gap-2"
                disabled={statementLoading || !generatedStatement}
              >
                <Copy size={16} /> 전체 복사
              </button>
            </div>
          </div>
        </div>
      )}
      <ConfirmationModal
        isOpen={modalState.isOpen}
        title={modalState.title}
        message={modalState.message}
        onConfirm={modalState.onConfirm}
        onCancel={closeModal}
        confirmText={modalState.confirmText}
        isDestructive={modalState.isDestructive}
      />
    </div>
  );
};

export default CaseDetail;
