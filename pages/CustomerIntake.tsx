
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Plus, Trash2, Calculator, ArrowRight, 
  User as UserIcon,
  Briefcase, Home, DollarSign, FileText, MapPin, CreditCard, Calendar, HeartPulse, Scale, CheckSquare, Edit, AlertTriangle, Loader2, Edit2, XCircle, List, Lock
} from 'lucide-react';
import { DebtItem, AssetDetail, IntakeData, CaseType, Lead, IncomeSource, IncomeType, BusinessInfo, AssetType, AssetOwner, PayType, AppSettings, DebtType, FeeLoanInfo, ConsultationLog, CalendarEvent, User } from '../types';
import { submitIntake, updateIntake, fetchSettings, createCalendarEvent, fetchCalendarEvents, updateCaseStatus, deleteCalendarEvent } from '../services/api';
import { formatNumber, calculateManAge, detectJurisdiction, generateDateOptions, formatKoreanCurrency } from '../utils';
import MoneyInput from '../components/MoneyInput';
import { useAuth } from '../contexts/AuthContext';
import ConfirmationModal from '../components/ConfirmationModal';

type AdultChildDetail = { year: string; month: string; day: string };

export const CustomerIntake: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user: currentUser } = useAuth();
  const state = location.state as { editMode?: boolean; initialData?: IntakeData; caseId?: string; lead?: Lead } | undefined;
  
  const [submitting, setSubmitting] = useState(false);
  const [activeSection, setActiveSection] = useState<number>(1);
  const [isEditMode, setIsEditMode] = useState(false);
  const [targetCaseId, setTargetCaseId] = useState<string | null>(null);
  const [sourceLeadId, setSourceLeadId] = useState<string | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);

  const residenceRef = useRef<HTMLDivElement>(null);
  const workplaceRef = useRef<HTMLDivElement>(null);
  const [residenceSuggestions, setResidenceSuggestions] = useState<string[]>([]);
  const [workplaceSuggestions, setWorkplaceSuggestions] = useState<string[]>([]);

  const { years, months, days } = generateDateOptions();
  const availableYears = [2025, 2026, 2027, 2028, 2029, 2030];

  // --- Form State ---
  const [clientData, setClientData] = useState({
    name: '',
    phone: '',
    birthYear: '1987',
    birthMonth: '1',
    birthDay: '1',
    consultDate: new Date().toISOString().split('T')[0],
    applyYear: new Date().getFullYear(),
    dbVendor: '기타',
    caseNumber: '',
    portalPassword: '',
    
    prevHistoryExists: false,
    prevCaseNumber: '',
    prevDischargeYear: '',

    caseType: 'individual_rehab' as CaseType,
    residence: '', 
    workplace: '', 
    selectedCourt: '',
    
    isSingleParent: false,
    isBasicLivelihood: false,
    isRentFraud: false,
    isSevereDisability: false,
  });

  const [familyData, setFamilyData] = useState({
    maritalStatus: 'single' as 'single' | 'married' | 'divorced' | 'divorced_sending' | 'divorced_receiving',
    childSupportCost: 0,
    spouseIncome: 0,
    minorChildren: 0,
    minorChildrenFullRecognition: false,
    adultChildrenCount: 0,
    adultChildrenDetails: [] as AdultChildDetail[],
    otherDependents: 0,
    monthlyLivingCost: 0,
    monthlyRent: 0, 
    monthlyInsurance: 0,
    expUtilities: 0,
    expEducation: 0,
    expSpecialEdu: 0,
    expMedical: 0,
    expOther: 0,
    expHighIncomeExtraLimit: 0,
  });

  const [incomeSources, setIncomeSources] = useState<IncomeSource[]>([
    { id: 'inc-1', type: 'worker', amount: 0, tenureYears: 0, payType: 'bank' }
  ]);

  const [assets, setAssets] = useState<AssetDetail[]>([
    { id: 'asset-initial-1', owner: 'self', type: 'deposit', description: '주거지 임대보증금', marketValue: 0, loanBalance: 0, hasPledge: false, isExempt: false },
    { id: 'asset-initial-2', owner: 'self', type: 'vehicle', description: '주요 운행 차량', marketValue: 0, loanBalance: 0, hasPledge: false, isExempt: false }
  ]);

  const [debts, setDebts] = useState<DebtItem[]>([
    { id: `debt-${Date.now()}`, creditor: '', principal: 0, interest: 0, type: 'unsecured', isGamblingOrLuxury: false, isRecent: false }
  ]);
  const [consultationLogs, setConsultationLogs] = useState<ConsultationLog[]>([]);
  const [caseEvents, setCaseEvents] = useState<CalendarEvent[]>([]);

  // Log Management State
  const [newLogContent, setNewLogContent] = useState('');
  const [editingLog, setEditingLog] = useState<{ id: string; content: string } | null>(null);
  const [isAddingLog, setIsAddingLog] = useState(false);
  const [isSavingLog, setIsSavingLog] = useState(false);

  const [feeData, setFeeData] = useState({ totalFee: 0, installments: 1, startDate: new Date().toISOString().split('T')[0] });
  const [feeLoanData, setFeeLoanData] = useState<FeeLoanInfo>({ useFeeLoan: false, amount: 0, term: 12, contractDate: new Date().toISOString().split('T')[0], firstRepaymentDate: new Date().toISOString().split('T')[0], interestRate: 20 });

  const [scheduleFollowUp, setScheduleFollowUp] = useState(false);
  const [isScheduling, setIsScheduling] = useState(false);
  const [followUp, setFollowUp] = useState({
    date: new Date(new Date().setDate(new Date().getDate() + 7)).toISOString().split('T')[0],
    time: '10:00',
    title: ''
  });

  const [modalState, setModalState] = useState({ isOpen: false, title: '', message: '', onConfirm: () => {}, isDestructive: false, confirmText: '확인' });
  const closeModal = () => setModalState({ ...modalState, isOpen: false });

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const s = await fetchSettings();
        setSettings(s);
        if (s.caseTypes.length > 0 && !state?.initialData) {
            setClientData(prev => ({...prev, caseType: s.caseTypes[0].key as CaseType}))
        }
         if (s.dbVendors.length > 0 && !state?.initialData) {
            setClientData(prev => ({...prev, dbVendor: s.dbVendors[0]}))
        }
      } catch (e) { console.error("Failed to load settings"); }
    };
    loadConfig();
  }, [state]);

  useEffect(() => {
    const initializeForm = async () => {
      if (state?.caseId) {
        setTargetCaseId(state.caseId);
      }
      if (state?.editMode && state.initialData) {
        const data = state.initialData;
        setIsEditMode(true);
        setTargetCaseId(state.caseId || null);

        const [birthYear, birthMonth, birthDay] = data.birthDate.split('-');
        setClientData({
          name: data.clientName,
          phone: data.phoneNumber,
          birthYear: birthYear || '1987',
          birthMonth: String(parseInt(birthMonth, 10)) || '1',
          birthDay: String(parseInt(birthDay, 10)) || '1',
          consultDate: data.consultDate,
          applyYear: data.applyYear || new Date().getFullYear(),
          dbVendor: data.dbVendor,
          caseNumber: data.caseNumber || '',
          portalPassword: data.portalPassword || '',
          prevHistoryExists: data.prevHistory.exists,
          prevCaseNumber: data.prevHistory.caseNumber || '',
          prevDischargeYear: data.prevHistory.dischargeYear || '',
          caseType: data.caseType,
          residence: data.residence,
          workplace: data.workplace,
          selectedCourt: data.selectedCourt,
          isSingleParent: data.specialCircumstances.singleParent,
          isBasicLivelihood: data.specialCircumstances.basicLivelihood,
          isRentFraud: data.specialCircumstances.rentFraud,
          isSevereDisability: data.specialCircumstances.severeDisability,
        });
        
        const adultChildrenDetails = (data.adultChildrenDetails || []).map(d => {
            const [year, month, day] = d.birthDate.split('-');
            return { year, month: String(parseInt(month, 10)), day: String(parseInt(day, 10)) };
        });

        setFamilyData({
          maritalStatus: data.maritalStatus,
          childSupportCost: data.childSupportCost || 0,
          spouseIncome: data.spouseIncome || 0,
          minorChildren: data.minorChildren,
          minorChildrenFullRecognition: data.minorChildrenFullRecognition,
          adultChildrenCount: data.adultChildrenCount || 0,
          adultChildrenDetails: adultChildrenDetails,
          otherDependents: data.otherDependents,
          monthlyLivingCost: data.monthlyLivingCost || 0,
          monthlyRent: data.monthlyRent || 0,
          monthlyInsurance: data.monthlyInsurance || 0,
          expUtilities: data.extraLivingCost.utilities || 0,
          expEducation: data.extraLivingCost.education || 0,
          expSpecialEdu: data.extraLivingCost.specialEducation || 0,
          expMedical: data.extraLivingCost.medical || 0,
          expOther: data.extraLivingCost.other || 0,
          expHighIncomeExtraLimit: data.extraLivingCost.highIncomeExtraLimit || 0,
        });

        setIncomeSources(data.incomeSources.map(i => ({...i, id: i.id || `inc-${Math.random()}`})));
        setAssets(data.assets.map(a => ({...a, id: a.id || `asset-${Math.random()}`})));
        setDebts(data.debts.map(d => ({...d, id: d.id || `debt-${Math.random()}`})));
        
        setConsultationLogs(data.consultationLogs || []);
        
        setFeeData({
            totalFee: data.feeTotal || 0,
            installments: data.feeInstallments || 1,
            startDate: data.feeStartDate || new Date().toISOString().split('T')[0]
        });

        if(data.feeLoanInfo) {
            setFeeLoanData(data.feeLoanInfo);
        }

        if (data.clientName) {
            try {
                const events = await fetchCalendarEvents(data.clientName);
                setCaseEvents(events);
            } catch (e) {
                console.error("Failed to fetch case events:", e);
                setCaseEvents([]);
            }
        }
      } else if (state?.lead) {
        setClientData(prev => ({ ...prev, name: state.lead.clientName, phone: state.lead.phone }));
        setSourceLeadId(state.lead.id);
      }
    };
    initializeForm();
  }, [state]);
  
  useEffect(() => {
    setFamilyData(prev => {
        const currentCount = prev.adultChildrenDetails.length;
        const targetCount = prev.adultChildrenCount;
        if (currentCount === targetCount) return prev;

        let newDetails = [...prev.adultChildrenDetails];
        if (targetCount > currentCount) {
            for (let i = 0; i < targetCount - currentCount; i++) {
                newDetails.push({ year: '1995', month: '1', day: '1' });
            }
        } else {
            newDetails = newDetails.slice(0, targetCount);
        }
        return { ...prev, adultChildrenDetails: newDetails };
    });
  }, [familyData.adultChildrenCount]);

  const formattedBirthDate = useMemo(() => 
    `${clientData.birthYear}-${clientData.birthMonth.padStart(2,'0')}-${clientData.birthDay.padStart(2,'0')}`,
    [clientData.birthYear, clientData.birthMonth, clientData.birthDay]
  );

  const manAge = useMemo(() => 
    calculateManAge(formattedBirthDate, clientData.consultDate),
    [formattedBirthDate, clientData.consultDate]
  );

  const recommendedCourts = useMemo<string[]>(() => {
    if (!settings) return [];
    const courts = new Set<string>();
    if (clientData.residence) {
      const res = detectJurisdiction(clientData.residence, settings.courtRegionMap);
      if (res && res.court !== '기타지방법원') courts.add(res.court);
    }
    if (clientData.workplace) {
      const work = detectJurisdiction(clientData.workplace, settings.courtRegionMap);
      if (work && work.court !== '기타지방법원') courts.add(work.court);
    }
    return Array.from(courts);
  }, [clientData.residence, clientData.workplace, settings]);

  const handleAddressChange = (field: 'residence' | 'workplace', value: string) => {
    setClientData(prev => ({ ...prev, [field]: value }));
    if (value.length > 0 && settings?.courtRegionMap) {
        const uniqueKeywords = Array.from(new Set(settings.courtRegionMap.map(item => item.keyword)));
        const matches = uniqueKeywords
            .filter((k: string) => k.includes(value))
            .slice(0, 10);
        if (field === 'residence') setResidenceSuggestions(matches);
        else setWorkplaceSuggestions(matches);
    } else {
        setResidenceSuggestions([]);
        setWorkplaceSuggestions([]);
    }
  };

  const handleSuggestionClick = (field: 'residence' | 'workplace', value: string) => {
    setClientData(prev => ({ ...prev, [field]: value }));
    setResidenceSuggestions([]);
    setWorkplaceSuggestions([]);
  };

  const addAsset = () => {
    setAssets([...assets, { id: `asset-${Date.now()}`, owner: 'self', type: 'other', description: '', marketValue: 0, loanBalance: 0, hasPledge: false, isExempt: false }]);
  };
  const updateAsset = (id: string, field: keyof Omit<AssetDetail, 'id'>, value: any) => {
    setAssets(assets.map(a => a.id === id ? { ...a, [field]: value } : a));
  };
  const removeAsset = (id: string) => {
    setAssets(assets.filter(a => a.id !== id));
  };
  
  const addDebt = () => {
    setDebts([...debts, { id: `debt-${Date.now()}`, creditor: '', principal: 0, interest: 0, type: 'unsecured', isGamblingOrLuxury: false, isRecent: false }]);
  };
  const updateDebt = (id: string, field: keyof Omit<DebtItem, 'id'>, value: any) => {
    setDebts(debts.map(d => d.id === id ? { ...d, [field]: value } : d));
  };
  const removeDebt = (id: string) => {
    if (debts.length > 1) {
      setDebts(debts.filter(d => d.id !== id));
    }
  };
  
  const addIncomeSource = () => {
    setIncomeSources([...incomeSources, { id: `inc-${Date.now()}`, type: 'worker', amount: 0, tenureYears: 0, payType: 'bank' }]);
  };

  const updateIncomeSource = (id: string, field: keyof Omit<IncomeSource, 'id'>, value: any) => {
    setIncomeSources(incomeSources.map(inc => inc.id === id ? { ...inc, [field]: value } : inc));
  };

  const removeIncomeSource = (id: string) => {
    if (incomeSources.length <= 1) return;
    setIncomeSources(incomeSources.filter(inc => inc.id !== id));
  };
  
  const buildPayload = (): IntakeData => {
    const formattedAdultChildren = familyData.adultChildrenDetails.map(d => ({
        birthDate: `${d.year}-${d.month.padStart(2,'0')}-${d.day.padStart(2,'0')}`
    }));

    const payload: IntakeData = {
        clientName: clientData.name, phoneNumber: clientData.phone, portalPassword: clientData.portalPassword,
        birthDate: formattedBirthDate, consultDate: clientData.consultDate, applyYear: clientData.applyYear,
        dbVendor: clientData.dbVendor, caseType: clientData.caseType, residence: clientData.residence,
        workplace: clientData.workplace, selectedCourt: clientData.selectedCourt || '기타지방법원',
        prevHistory: { exists: clientData.prevHistoryExists, caseNumber: clientData.prevCaseNumber, dischargeYear: clientData.prevDischargeYear },
        maritalStatus: familyData.maritalStatus, spouseIncome: familyData.spouseIncome, childSupportCost: familyData.childSupportCost,
        minorChildren: familyData.minorChildren, minorChildrenFullRecognition: familyData.minorChildrenFullRecognition,
        adultChildrenCount: familyData.adultChildrenCount, adultChildrenDetails: formattedAdultChildren, otherDependents: familyData.otherDependents,
        incomeSources: incomeSources, monthlyLivingCost: familyData.monthlyLivingCost, monthlyRent: familyData.monthlyRent,
        monthlyInsurance: familyData.monthlyInsurance,
        extraLivingCost: { utilities: familyData.expUtilities, education: familyData.expEducation, specialEducation: familyData.expSpecialEdu, medical: familyData.expMedical, other: familyData.expOther, highIncomeExtraLimit: familyData.expHighIncomeExtraLimit },
        specialCircumstances: { singleParent: clientData.isSingleParent, basicLivelihood: clientData.isBasicLivelihood, rentFraud: clientData.isRentFraud, severeDisability: clientData.isSevereDisability },
        assets, debts, consultationLogs,
        feeTotal: feeData.totalFee, feeInstallments: feeData.installments, feeStartDate: feeData.startDate,
        feeLoanInfo: feeLoanData.useFeeLoan ? feeLoanData : undefined,
    };
    return payload;
  };

  const handleAddLog = async () => {
    if (!newLogContent.trim() || !currentUser) return;
    setIsAddingLog(true);

    const newLog: ConsultationLog = {
      id: `log-${Date.now()}`, date: new Date().toISOString(),
      consultantId: currentUser.id, consultantName: currentUser.name,
      content: newLogContent.trim(),
    };
    const updatedLogs = [newLog, ...consultationLogs];

    if (isEditMode && targetCaseId) {
      try {
        const payload = { ...buildPayload(), consultationLogs: updatedLogs };
        const result = await updateIntake(targetCaseId, payload);
        if (result.success) {
          setConsultationLogs(updatedLogs);
          setNewLogContent('');
        } else { throw new Error('API returned false'); }
      } catch (error) { alert("상담 기록 추가에 실패했습니다."); } 
      finally { setIsAddingLog(false); }
    } else {
      setConsultationLogs(updatedLogs);
      setNewLogContent('');
      setIsAddingLog(false);
    }
  };

  const handleSaveLog = async () => {
    if (!editingLog || !isEditMode || !targetCaseId) return;
    setIsSavingLog(true);

    const updatedLogs = consultationLogs.map(log => 
        log.id === editingLog.id ? { ...log, content: editingLog.content } : log
    );

    try {
        const payload = { ...buildPayload(), consultationLogs: updatedLogs };
        const result = await updateIntake(targetCaseId, payload);
        if (result.success) {
            setConsultationLogs(updatedLogs);
            setEditingLog(null);
        } else { throw new Error('Failed to save log.'); }
    } catch (error) { alert("상담 기록 저장에 실패했습니다."); } 
    finally { setIsSavingLog(false); }
  };
  
  const handleDeleteLog = (logId: string) => {
    if (!isEditMode) { // Only delete from local state if not in edit mode
        setConsultationLogs(consultationLogs.filter(log => log.id !== logId));
        return;
    }

    setModalState({
        isOpen: true, title: '상담 기록 삭제', message: '이 상담 기록을 정말로 삭제하시겠습니까?',
        onConfirm: async () => {
            if (!targetCaseId) return;
            const originalLogs = [...consultationLogs];
            const updatedLogs = consultationLogs.filter(log => log.id !== logId);
            
            setConsultationLogs(updatedLogs); // Optimistic update
            closeModal();

            try {
                const payload = { ...buildPayload(), consultationLogs: updatedLogs };
                const result = await updateIntake(targetCaseId, payload);
                if (!result.success) { throw new Error('Failed to delete log.'); }
            } catch (error) {
                alert("상담 기록 삭제에 실패했습니다.");
                setConsultationLogs(originalLogs);
            }
        },
        isDestructive: true, confirmText: '삭제'
    });
  };

  const handleScheduleNow = async (e: React.MouseEvent) => {
    e.preventDefault(); 
    if (!currentUser) {
        alert('사용자 정보가 없습니다. 다시 로그인해주세요.');
        return;
    }
    if (!clientData.name) {
        alert('상담을 예약하려면 기본/사건 탭에서 고객명을 먼저 입력해주세요.');
        return;
    }
    if (!followUp.date) {
      alert('예약 날짜를 선택해주세요.');
      return;
    }
    
    setIsScheduling(true);
    try {
        const newEvent: CalendarEvent = {
            id: `followup-${Date.now()}`, ownerId: currentUser.id, ownerName: currentUser.name,
            title: followUp.title || `${clientData.name}님 후속 상담`,
            date: followUp.date, time: followUp.time, type: 'consult',
            clientName: clientData.name, status: 'pending'
        };
        const success = await createCalendarEvent(newEvent);
        
        if (success) {
            setCaseEvents(prev => [newEvent, ...prev]);
            alert('일정이 예약되었습니다. 하단 타임라인을 확인하세요.');
            setScheduleFollowUp(false);
            setFollowUp({
                date: new Date(new Date().setDate(new Date().getDate() + 7)).toISOString().split('T')[0],
                time: '10:00', title: ''
            });
        } else { throw new Error('API returned false'); }
    } catch (err) {
      alert('일정 예약에 실패했습니다.');
      console.error(err);
    } finally {
      setIsScheduling(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (activeSection < 6) {
        setActiveSection(s => Math.min(6, s + 1));
        return;
    }

    if (!clientData.name || !clientData.phone) {
      alert("필수 정보를 입력해주세요 (기본/사건 탭)");
      setActiveSection(1);
      return;
    }
    setSubmitting(true);
    try {
      const payload = buildPayload();
      
      const result = isEditMode && targetCaseId 
        ? await updateIntake(targetCaseId, payload)
        : await submitIntake(payload, sourceLeadId || undefined);

      if (result.success) {
        alert(isEditMode ? "수정이 완료되었습니다." : "접수가 완료되었습니다.");
        navigate(`/case/${result.caseId}`);
      }
    } catch (error) {
      alert("저장 중 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = "w-full p-3 bg-slate-950 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-600 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all";
  const labelClass = "block text-sm font-medium text-slate-400 mb-1";
  
  const totalDependents = useMemo(() => familyData.minorChildren + (familyData.adultChildrenCount || 0) + familyData.otherDependents, [familyData]);
  const totalMonthlyIncome = useMemo(() => incomeSources.reduce((sum, source) => sum + source.amount, 0), [incomeSources]);
  const totalLiquidationValue = useMemo(() => assets.reduce((sum, asset) => {
    if (asset.isExempt) return sum;
    const value = asset.marketValue - (asset.hasPledge ? asset.loanBalance : 0);
    return sum + Math.max(0, value);
  }, 0), [assets]);
  const totalDebt = useMemo(() => debts.reduce((sum, d) => sum + d.principal, 0), [debts]);
  
  const timelineItems = useMemo(() => {
    const logs = (consultationLogs || []).map(log => ({
        date: new Date(log.date), type: 'log' as const, data: log, id: `log-${log.id}`
    }));
    const events = (caseEvents || []).map(event => ({
        date: new Date(`${event.date}T${event.time || '00:00:00'}`), type: 'event' as const, data: event, id: `event-${event.id}`
    }));
    const combined = [...logs, ...events];
    combined.sort((a, b) => b.date.getTime() - a.date.getTime());
    return combined;
  }, [consultationLogs, caseEvents]);

  const calculatedLivingCost = useMemo(() => {
    if (!settings) return 0;
    const yearPolicy = settings.yearlyPolicies[clientData.applyYear];
    if (!yearPolicy) return 0;

    const householdSize = 1 + totalDependents;
    const medianIncomeValues = yearPolicy.medianIncome.values;
    let baseMedianIncome: number;

    if (householdSize > 6) {
        baseMedianIncome = medianIncomeValues[6] + (householdSize - 6) * yearPolicy.medianIncome.incrementOver7;
    } else {
        baseMedianIncome = medianIncomeValues[householdSize] || 0;
    }
    return Math.round(baseMedianIncome * 0.6);
  }, [settings, clientData.applyYear, totalDependents]);

  const renderSection1 = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-800/30 p-4 rounded-lg border border-slate-700/50">
         <div>
             <label className="block text-xs font-medium text-slate-500 mb-1">상담 일자</label>
             <input type="date" className={`${inputClass} py-2 text-sm`} value={clientData.consultDate} onChange={(e) => setClientData({...clientData, consultDate: e.target.value})} />
         </div>
         <div>
             <label className="block text-xs font-medium text-slate-500 mb-1">유입 경로</label>
             <select className={`${inputClass} py-2 text-sm`} value={clientData.dbVendor} onChange={(e) => setClientData({...clientData, dbVendor: e.target.value})}>
                {settings?.dbVendors.map(vendor => <option key={vendor} value={vendor}>{vendor}</option>) ?? <option>기타</option>}
             </select>
         </div>
         <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">사건 유형</label>
            <select className={`${inputClass} py-2 text-sm`} value={clientData.caseType} onChange={(e) => setClientData({ ...clientData, caseType: e.target.value as CaseType })}>
                {settings?.caseTypes.map(type => ( <option key={type.key} value={type.key}>{type.label}</option> ))}
            </select>
         </div>
         <div>
             <label className="block text-xs font-medium text-slate-500 mb-1">접수 연도</label>
             <select className={`${inputClass} py-2 text-sm`} value={clientData.applyYear} onChange={(e) => setClientData({...clientData, applyYear: Number(e.target.value)})}>
               {availableYears.map(year => <option key={year} value={year}>{year}년 기준</option>)}
             </select>
         </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className={labelClass}>고객명 *</label>
          <input type="text" className={inputClass} value={clientData.name} onChange={e => setClientData({...clientData, name: e.target.value})} placeholder="홍길동" />
        </div>
        <div>
          <label className={labelClass}>전화번호 *</label>
          <input type="text" className={inputClass} value={clientData.phone} onChange={e => setClientData({...clientData, phone: e.target.value})} placeholder="010-0000-0000" />
        </div>
        
        <div className="md:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-6 items-end">
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-[2fr,1fr] gap-6 items-end">
            <div>
              <label className={labelClass}>생년월일 *</label>
              <div className="flex gap-2 items-center">
                <select className={inputClass} value={clientData.birthYear} onChange={e => setClientData({...clientData, birthYear: e.target.value})}>
                  {years.map(y => <option key={y} value={y}>{y}년</option>)}
                </select>
                <select className={inputClass} value={clientData.birthMonth} onChange={e => setClientData({...clientData, birthMonth: e.target.value})}>
                  {months.map(m => <option key={m} value={m}>{m}월</option>)}
                </select>
                <select className={inputClass} value={clientData.birthDay} onChange={e => setClientData({...clientData, birthDay: e.target.value})}>
                  {days.map(d => <option key={d} value={d}>{d}일</option>)}
                </select>
                <div className="ml-2 px-3 py-2 rounded-lg text-sm font-bold whitespace-nowrap bg-slate-800 border border-slate-700 text-slate-300">
                    만 {manAge}세
                </div>
              </div>
            </div>
            <div>
              <label className={labelClass}>고객 포털 비밀번호</label>
              <input 
                type="text" 
                className={inputClass} 
                value={clientData.portalPassword} 
                onChange={e => setClientData({...clientData, portalPassword: e.target.value})} 
                placeholder="숫자 4자리 권장" 
              />
            </div>
          </div>
        </div>
        
        <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6 p-5 bg-slate-800/50 rounded-xl border border-slate-700">
          <div className="relative" ref={residenceRef}>
             <label className={labelClass}>거주지 (시/구/동)</label>
             <input type="text" className={inputClass} value={clientData.residence} onChange={e => handleAddressChange('residence', e.target.value)} onFocus={e => handleAddressChange('residence', e.target.value)} placeholder="예: 수원시 영통구" autoComplete="off" />
             {residenceSuggestions.length > 0 && (
                <ul className="absolute z-10 w-full bg-slate-800 border border-slate-700 rounded-lg mt-1 shadow-lg max-h-48 overflow-y-auto custom-scrollbar">
                    {residenceSuggestions.map(suggestion => (
                        <li key={suggestion} onMouseDown={() => handleSuggestionClick('residence', suggestion)} className="p-3 text-sm text-slate-300 hover:bg-blue-600 cursor-pointer"> {suggestion} </li>
                    ))}
                </ul>
            )}
          </div>
          <div className="relative" ref={workplaceRef}>
             <label className={labelClass}>직장 소재지 (시/구/동)</label>
             <input type="text" className={inputClass} value={clientData.workplace} onChange={e => handleAddressChange('workplace', e.target.value)} onFocus={e => handleAddressChange('workplace', e.target.value)} placeholder="예: 서울 강남구" autoComplete="off" />
            {workplaceSuggestions.length > 0 && (
                <ul className="absolute z-10 w-full bg-slate-800 border border-slate-700 rounded-lg mt-1 shadow-lg max-h-48 overflow-y-auto custom-scrollbar">
                    {workplaceSuggestions.map(suggestion => (
                        <li key={suggestion} onMouseDown={() => handleSuggestionClick('workplace', suggestion)} className="p-3 text-sm text-slate-300 hover:bg-blue-600 cursor-pointer"> {suggestion} </li>
                    ))}
                </ul>
            )}
          </div>
          <div className="md:col-span-2">
            <label className={`${labelClass} flex items-center gap-1`}><MapPin size={16} /> 관할법원 (자동 추천)</label>
            <div className="relative">
              <select className={inputClass} value={clientData.selectedCourt} onChange={e => setClientData({...clientData, selectedCourt: e.target.value})}>
                <option value="">주소지(거주/직장)를 먼저 입력해주세요</option>
                {recommendedCourts.map(court => ( <option key={court} value={court}>{court}</option> ))}
                {!recommendedCourts.includes(clientData.selectedCourt) && clientData.selectedCourt && ( <option value={clientData.selectedCourt}>{clientData.selectedCourt} (수동)</option> )}
              </select>
            </div>
          </div>
        </div>

        <div className="md:col-span-2 p-4 border border-slate-700 rounded-lg bg-slate-900/50">
            <label className="flex items-center gap-3 cursor-pointer group">
                <input 
                    type="checkbox" 
                    checked={clientData.prevHistoryExists}
                    onChange={e => setClientData({...clientData, prevHistoryExists: e.target.checked})}
                    className="w-5 h-5 rounded border-slate-600 bg-slate-800 text-blue-600 focus:ring-blue-500"
                />
                <span className="font-bold text-slate-200 group-hover:text-white transition-colors">개인회생/파산 진행 경험 있음</span>
            </label>
            
            {clientData.prevHistoryExists && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-800 animate-fade-in">
                    <div>
                        <label className={labelClass}>기존 사건 번호</label>
                        <input type="text" className={inputClass} value={clientData.prevCaseNumber} onChange={e => setClientData({...clientData, prevCaseNumber: e.target.value})} placeholder="예: 2020개회12345" />
                    </div>
                    <div>
                        <label className={labelClass}>면책 연도</label>
                        <input type="text" className={inputClass} value={clientData.prevDischargeYear} onChange={e => setClientData({...clientData, prevDischargeYear: e.target.value})} placeholder="예: 2023" />
                    </div>
                </div>
            )}
        </div>

        <div className="md:col-span-2 p-4 border border-purple-900/50 bg-purple-950/20 rounded-lg">
            <h4 className="text-sm font-bold text-purple-400 mb-3 flex items-center gap-2">
                특별 고려 사항 (체크 시 24개월 변제 대상)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={clientData.isSingleParent} onChange={e => setClientData({...clientData, isSingleParent: e.target.checked})} className="w-4 h-4 rounded border-purple-700 bg-slate-900 text-purple-600 focus:ring-purple-500" />
                    <span className="text-xs text-slate-300">한부모 가족지원</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={clientData.isBasicLivelihood} onChange={e => setClientData({...clientData, isBasicLivelihood: e.target.checked})} className="w-4 h-4 rounded border-purple-700 bg-slate-900 text-purple-600 focus:ring-purple-500" />
                    <span className="text-xs text-slate-300">기초생활 수급자</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={clientData.isRentFraud} onChange={e => setClientData({...clientData, isRentFraud: e.target.checked})} className="w-4 h-4 rounded border-purple-700 bg-slate-900 text-purple-600 focus:ring-purple-500" />
                    <span className="text-xs text-slate-300">전세사기 피해자</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={clientData.isSevereDisability} onChange={e => setClientData({...clientData, isSevereDisability: e.target.checked})} className="w-4 h-4 rounded border-purple-700 bg-slate-900 text-purple-600 focus:ring-purple-500" />
                    <span className="text-xs text-slate-300">중증 장애</span>
                </label>
            </div>
        </div>
      </div>
    </div>
  );

  const renderSection2 = () => {
    const handleAdultChildDetailChange = (index: number, field: keyof AdultChildDetail, value: string) => {
        setFamilyData(prev => {
            const newDetails = [...prev.adultChildrenDetails];
            newDetails[index] = { ...newDetails[index], [field]: value };
            return { ...prev, adultChildrenDetails: newDetails };
        });
    };

    return (
    <div className="space-y-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <div><label className={labelClass}>혼인 상태</label><select className={inputClass} value={familyData.maritalStatus} onChange={e => setFamilyData({...familyData, maritalStatus: e.target.value as any})}><option value="single">미혼</option><option value="married">기혼</option><option value="divorced">이혼</option></select></div>
            <div><label className={labelClass}>미성년 자녀 수</label><select className={inputClass} value={familyData.minorChildren} onChange={e => setFamilyData({...familyData, minorChildren: Number(e.target.value)})}>{Array.from({length:8}).map((_,i) => <option key={i} value={i}>{i}명</option>)}</select></div>
            <div className="col-span-2"><label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 rounded" checked={familyData.minorChildrenFullRecognition} onChange={e => setFamilyData({...familyData, minorChildrenFullRecognition: e.target.checked})} /> <span className="text-sm text-slate-400">배우자 부재/장애 등 (1인 100% 인정)</span></label></div>
            <div><label className={labelClass}>성년 자녀 수 (최대 5명)</label><select className={inputClass} value={familyData.adultChildrenCount} onChange={e => setFamilyData({...familyData, adultChildrenCount: Number(e.target.value)})}>{Array.from({length:6}).map((_,i) => <option key={i} value={i}>{i}명</option>)}</select></div>
            <div><label className={labelClass}>기타 부양가족 수</label><select className={inputClass} value={familyData.otherDependents} onChange={e => setFamilyData({...familyData, otherDependents: Number(e.target.value)})}>{Array.from({length:6}).map((_,i) => <option key={i} value={i}>{i}명</option>)}</select></div>
            <div className="col-span-2 text-center py-2 bg-slate-800/50 rounded-lg"><span className="text-blue-400 font-bold">총 부양가족 수 (자동계산): {totalDependents}명</span></div>
        </div>

        {familyData.adultChildrenCount > 0 && (
            <div className="space-y-3 pt-4 border-t border-slate-800">
                <h4 className="text-sm font-bold text-slate-300">성년 자녀 생년월일</h4>
                {familyData.adultChildrenDetails.map((child, index) => (
                    <div key={index} className="flex gap-2 items-center">
                        <span className="text-xs text-slate-500 w-12">자녀 {index + 1}</span>
                        <select className={inputClass} value={child.year} onChange={e => handleAdultChildDetailChange(index, 'year', e.target.value)}>{years.map(y => <option key={y} value={y}>{y}년</option>)}</select>
                        <select className={inputClass} value={child.month} onChange={e => handleAdultChildDetailChange(index, 'month', e.target.value)}>{months.map(m => <option key={m} value={m}>{m}월</option>)}</select>
                        <select className={inputClass} value={child.day} onChange={e => handleAdultChildDetailChange(index, 'day', e.target.value)}>{days.map(d => <option key={d} value={d}>{d}일</option>)}</select>
                    </div>
                ))}
            </div>
        )}

        <div className="space-y-6 pt-6 border-t border-slate-800">
            <h3 className="text-lg font-bold text-white flex items-center gap-2"><HeartPulse size={20} className="text-pink-500" /> 생계비 및 추가 공제 (월 기준)</h3>
            <div><label className={labelClass}>인정 생계비 (수동 입력)</label><input type="text" className={`${inputClass} text-right`} placeholder={`자동 계산: ${formatNumber(calculatedLivingCost)}원`} value={familyData.monthlyLivingCost > 0 ? formatNumber(familyData.monthlyLivingCost) : ''} onChange={e => setFamilyData({...familyData, monthlyLivingCost: Number(e.target.value.replace(/,/g, ''))})} /><p className="text-xs text-slate-500 mt-1">* 0으로 입력 시 위 금액이 자동으로 적용됩니다.</p></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div><label className={labelClass}>월세 (주거비)</label><MoneyInput unit={10000} value={familyData.monthlyRent} onValueChange={v => setFamilyData({...familyData, monthlyRent: v})} /></div>
                <div><label className={labelClass}>월 보험료 (보장성)</label><MoneyInput unit={10000} value={familyData.monthlyInsurance} onValueChange={v => setFamilyData({...familyData, monthlyInsurance: v})} /></div>
                <div><label className={labelClass}>배우자 월소득</label><MoneyInput unit={10000} value={familyData.spouseIncome} onValueChange={v => setFamilyData({...familyData, spouseIncome: v})} /></div>
            </div>
            <div className="p-4 bg-slate-800/50 rounded-lg space-y-4 border border-slate-700">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div><label className={labelClass}>전기/가스/수도/관리비</label><MoneyInput unit={10000} value={familyData.expUtilities} onValueChange={v => setFamilyData({...familyData, expUtilities: v})} /></div>
                    <div><label className={labelClass}>자녀 교육비</label><MoneyInput unit={10000} value={familyData.expEducation} onValueChange={v => setFamilyData({...familyData, expEducation: v})} /></div>
                    <div><label className={labelClass}>특수 교육비</label><MoneyInput unit={10000} value={familyData.expSpecialEdu} onValueChange={v => setFamilyData({...familyData, expSpecialEdu: v})} /></div>
                    <div><label className={labelClass}>고정 의료비</label><MoneyInput unit={10000} value={familyData.expMedical} onValueChange={v => setFamilyData({...familyData, expMedical: v})} /></div>
                    <div><label className={labelClass}>기타 매월 추가비</label><MoneyInput unit={10000} value={familyData.expOther} onValueChange={v => setFamilyData({...familyData, expOther: v})} /></div>
                    <div><label className={labelClass}>고소득자 기타 생계비 한도</label><MoneyInput unit={10000} value={familyData.expHighIncomeExtraLimit} onValueChange={v => setFamilyData({...familyData, expHighIncomeExtraLimit: v})} /></div>
                </div>
            </div>
        </div>
    </div>
  )};

  const renderSection3 = () => {
    const incomeTypeLabels: Record<IncomeType, string> = { worker: '급여소득자 (4대보험)', worker_no_ins: '급여소득자 (4대보험 X)', freelancer: '프리랜서', business: '개인사업자', unemployed: '무직' };
    const payTypeLabels: Record<PayType, string> = { bank: '통장 수령', cash: '현금 수령', crypto: '가상화폐' };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center"><h3 className="text-lg font-bold text-white">소득 현황</h3><button type="button" onClick={addIncomeSource} className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg flex items-center gap-1"><Plus size={16} /> 소득 추가</button></div>
            {incomeSources.map((source, idx) => (
                <div key={source.id} className="bg-slate-800/50 p-5 rounded-xl border border-slate-700 relative">
                     {incomeSources.length > 1 && <button type="button" onClick={() => removeIncomeSource(source.id!)} className="absolute top-3 right-3 p-1 text-slate-500 hover:text-red-500"><Trash2 size={16}/></button>}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div><label className={labelClass}>직업 구분</label><select className={inputClass} value={source.type} onChange={e => updateIncomeSource(source.id!, 'type', e.target.value as IncomeType)}>{Object.entries(incomeTypeLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div>
                        <div><label className={labelClass}>월 평균 순소득 (만원)</label><MoneyInput unit={10000} value={source.amount} onValueChange={v => updateIncomeSource(source.id!, 'amount', v)} /></div>
                        <div><label className={labelClass}>재직 기간 (년)</label><select className={inputClass} value={source.tenureYears} onChange={e => updateIncomeSource(source.id!, 'tenureYears', Number(e.target.value))}>{Array.from({length:31}).map((_,i) => <option key={i} value={i}>{i === 0 ? '1년 미만' : `${i}년`}</option>)}</select></div>
                        <div><label className={labelClass}>급여 수령 방법</label><select className={inputClass} value={source.payType} onChange={e => updateIncomeSource(source.id!, 'payType', e.target.value as PayType)}>{Object.entries(payTypeLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div>
                    </div>
                </div>
            ))}
             <div className="text-right py-2 text-lg font-bold"><span className="text-slate-400">총 월 소득: </span><span className="text-white">{formatKoreanCurrency(totalMonthlyIncome)}</span></div>
        </div>
    );
  };
  
  const renderSection4 = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold text-white">자산 목록</h3>
        <button type="button" onClick={addAsset} className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg flex items-center gap-1">
          <Plus size={16} /> 자산 추가
        </button>
      </div>
      {assets.map((asset) => (
        <div key={asset.id} className="bg-slate-800/50 p-5 rounded-xl border border-slate-700 relative">
          <button type="button" onClick={() => removeAsset(asset.id!)} className="absolute top-3 right-3 p-1 text-slate-500 hover:text-red-500">
            <Trash2 size={16}/>
          </button>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div><label className={labelClass}>소유자</label><select className={inputClass} value={asset.owner} onChange={e => updateAsset(asset.id!, 'owner', e.target.value as AssetOwner)}><option value="self">본인</option><option value="spouse">배우자</option></select></div>
            <div><label className={labelClass}>자산 종류</label><select className={inputClass} value={asset.type} onChange={e => updateAsset(asset.id!, 'type', e.target.value as AssetType)}><option value="deposit">임대차 보증금</option><option value="realestate">부동산</option><option value="vehicle">자동차</option><option value="insurance">보험</option><option value="severance">퇴직금</option><option value="stock">주식/가상화폐</option><option value="other">기타</option></select></div>
            <div><label className={labelClass}>상세 내용</label><input type="text" className={inputClass} value={asset.description} onChange={e => updateAsset(asset.id!, 'description', e.target.value)} /></div>
            <div><label className={labelClass}>시세/환급금 (만원)</label><MoneyInput unit={10000} value={asset.marketValue} onValueChange={v => updateAsset(asset.id!, 'marketValue', v)} /></div>
            <div><label className={labelClass}>담보대출 잔액 (만원)</label><MoneyInput unit={10000} value={asset.loanBalance} onValueChange={v => updateAsset(asset.id!, 'loanBalance', v)} /></div>
            <div className="md:pt-8 flex flex-col gap-3 justify-center">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
                <input type="checkbox" className="w-4 h-4 rounded bg-slate-900 border-slate-600 text-blue-500 focus:ring-blue-500" checked={asset.hasPledge} onChange={e => updateAsset(asset.id!, 'hasPledge', e.target.checked)} />
                질권 설정 여부 (체크 시 대출 차감 반영)
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
                <input type="checkbox" className="w-4 h-4 rounded bg-slate-900 border-slate-600 text-blue-500 focus:ring-blue-500" checked={asset.isExempt} onChange={e => updateAsset(asset.id!, 'isExempt', e.target.checked)} />
                면제 재산 여부 (체크 시 청산가치 미반영)
              </label>
            </div>
          </div>
        </div>
      ))}
      <div className="text-right py-2 text-lg font-bold">
        <span className="text-slate-400">총 청산가치(예상): </span>
        <span className="text-emerald-400">{formatKoreanCurrency(totalLiquidationValue)}</span>
      </div>
    </div>
  );
  
  const renderSection5 = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold text-white">채무 목록</h3>
        <button type="button" onClick={addDebt} className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg flex items-center gap-1">
          <Plus size={16} /> 채권자 추가
        </button>
      </div>
      {debts.map((debt) => (
        <div key={debt.id} className="bg-slate-800/50 p-5 rounded-xl border border-slate-700 relative">
          <div className="grid grid-cols-1 md:grid-cols-[2fr,2fr,1.5fr,1.8fr,0.5fr] gap-4 items-end">
            <div><label className={labelClass}>채권자명</label><input type="text" className={inputClass} placeholder="예: OO카드" value={debt.creditor} onChange={e => updateDebt(debt.id!, 'creditor', e.target.value)} /></div>
            <div><label className={labelClass}>채무금액 (만원)</label><MoneyInput unit={10000} value={debt.principal} onValueChange={v => updateDebt(debt.id!, 'principal', v)} /></div>
            <div><label className={labelClass}>채무 성격</label><select className={inputClass} value={debt.type} onChange={e => updateDebt(debt.id!, 'type', e.target.value as DebtType)}><option value="unsecured">신용대출</option><option value="secured">담보대출</option><option value="tax">조세/공과금</option></select></div>
            
            <div className="flex flex-col justify-end">
                <div className="h-5 mb-1"></div> {/* Spacer to align with labels */}
                <div className="flex items-center gap-3 h-[46px] px-1">
                    <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-300 whitespace-nowrap" title="도박, 코인, 사치성 채무 여부">
                        <input type="checkbox" className="w-4 h-4 rounded bg-slate-900 border-slate-600 text-blue-500 focus:ring-blue-500" checked={debt.isGamblingOrLuxury} onChange={e => updateDebt(debt.id!, 'isGamblingOrLuxury', e.target.checked)} /> 
                        <span className="hidden lg:inline">도박/코인</span>
                        <span className="lg:hidden">사행성</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-300 whitespace-nowrap" title="최근 1년 이내 발생한 채무">
                        <input type="checkbox" className="w-4 h-4 rounded bg-slate-900 border-slate-600 text-blue-500 focus:ring-blue-500" checked={debt.isRecent} onChange={e => updateDebt(debt.id!, 'isRecent', e.target.checked)} /> 
                        <span className="hidden lg:inline">최근 1년</span>
                        <span className="lg:hidden">최근</span>
                    </label>
                </div>
            </div>

            <button type="button" onClick={() => removeDebt(debt.id!)} className="p-3 text-red-500 hover:bg-red-900/20 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed h-[46px] flex items-center justify-center mb-[1px]" disabled={debts.length <= 1}><Trash2 size={20}/></button>
          </div>
        </div>
      ))}
      <div className="text-right py-2 text-lg font-bold">
        <span className="text-slate-400">총 부채: </span>
        <span className="text-red-400">{formatKoreanCurrency(totalDebt)}</span>
      </div>
    </div>
  );

  const renderSection6 = () => (
    <div className="space-y-8">
      <div className="bg-slate-800/30 p-5 rounded-xl border border-slate-700">
        <h3 className="font-bold text-white flex items-center gap-2 mb-4"><List size={18} className="text-blue-400" /> 상담 기록 및 일정</h3>
        <textarea className={`${inputClass} h-24 mb-2`} placeholder="새로운 상담 내용을 입력하세요..." value={newLogContent} onChange={(e) => setNewLogContent(e.target.value)} disabled={isAddingLog} />
        <div className="flex justify-end">
          <button type="button" onClick={handleAddLog} disabled={!newLogContent.trim() || isAddingLog} className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
            {isAddingLog ? <Loader2 className="animate-spin" size={16} /> : <Plus size={16} />} 기록 추가
          </button>
        </div>
        <div className="mt-4 pt-4 border-t border-slate-700/50">
          {timelineItems.length === 0 ? <p className="text-sm text-slate-500 text-center py-4">상담 기록 및 예약된 일정이 없습니다.</p>
          : <div className="space-y-3 max-h-96 overflow-y-auto custom-scrollbar pr-2">
              {timelineItems.map(item => {
                  if (item.type === 'log') {
                      const log = item.data as ConsultationLog;
                      return (
                          <div key={item.id} className="bg-slate-950 p-3 rounded-lg border border-slate-800/50">
                             {editingLog?.id === log.id ? (
                                <div className="space-y-2">
                                    <textarea value={editingLog.content} onChange={(e) => setEditingLog({ ...editingLog, content: e.target.value })}
                                        className="w-full p-2 bg-slate-950 border border-slate-700 rounded-lg text-slate-200" rows={4} />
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
                                      {isEditMode && (
                                        <div className="flex gap-2">
                                            <button onClick={() => setEditingLog({ id: log.id, content: log.content })} className="text-slate-500 hover:text-blue-400"><Edit2 size={14} /></button>
                                            <button onClick={() => handleDeleteLog(log.id)} className="text-slate-500 hover:text-red-400"><Trash2 size={14} /></button>
                                        </div>
                                      )}
                                  </div>
                                  <p className="text-sm text-slate-300 whitespace-pre-wrap">{log.content}</p>
                                </>
                              )}
                          </div>
                      );
                  } else { // 'event'
                      const event = item.data as CalendarEvent;
                      const eventDate = new Date(event.date);
                      const today = new Date(); today.setHours(0,0,0,0);
                      const isUpcoming = eventDate >= today;
                      return (
                          <div key={item.id} className={`p-3 rounded-lg border ${isUpcoming ? 'bg-blue-950/50 border-blue-800/60' : 'bg-slate-950/50 border-slate-800/50 opacity-70'}`}>
                              <div className="flex justify-between items-start">
                                  <div>
                                      <span className={`font-bold flex items-center gap-2 text-xs ${isUpcoming ? 'text-blue-400' : 'text-slate-400'}`}>
                                          <Calendar size={14}/> {isUpcoming ? '예정된 일정' : '지난 일정'}
                                      </span>
                                      <p className="text-sm text-slate-300 font-semibold mt-1">{event.title}</p>
                                  </div>
                                  <div className="text-right">
                                      <span className="text-xs text-slate-500">{new Date(item.date).toLocaleString('ko-KR')}</span>
                                  </div>
                              </div>
                          </div>
                      );
                  }
              })}
            </div>
          }
        </div>
      </div>
      
      <div className="bg-slate-800/30 p-5 rounded-xl border border-slate-700">
        <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={scheduleFollowUp} onChange={e => setScheduleFollowUp(e.target.checked)} className="w-5 h-5 rounded bg-slate-900 border-slate-600 text-blue-500 focus:ring-blue-500" />
            <span className="font-bold text-white flex items-center gap-2"><Calendar size={18} className="text-orange-400" /> 다음 상담 일정 예약</span>
        </label>
        {scheduleFollowUp && (
            <div className="space-y-4 mt-4 pt-4 border-t border-slate-700/50 animate-fade-in">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div><label className={labelClass}>예약일</label><input type="date" className={inputClass} value={followUp.date} onChange={e => setFollowUp({...followUp, date: e.target.value})} /></div>
                  <div><label className={labelClass}>시간</label><input type="time" className={inputClass} value={followUp.time} onChange={e => setFollowUp({...followUp, time: e.target.value})} /></div>
                  <div><label className={labelClass}>일정 제목</label><input type="text" className={inputClass} value={followUp.title} placeholder={`${clientData.name}님 후속상담`} onChange={e => setFollowUp({...followUp, title: e.target.value})} /></div>
              </div>
              <div className="flex justify-end">
                <button 
                    type="button" 
                    onClick={handleScheduleNow} 
                    disabled={isScheduling || !followUp.date}
                    className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                >
                    {isScheduling ? <Loader2 className="animate-spin" size={16} /> : "예약하기"}
                </button>
              </div>
            </div>
        )}
      </div>

      <div className="bg-slate-800/30 p-5 rounded-xl border border-slate-700">
        <h3 className="font-bold text-white flex items-center gap-2 mb-4"><CreditCard size={18} className="text-emerald-400" /> 수임료 계약 설정</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div><label className={labelClass}>총 수임료 (만원)</label><MoneyInput unit={10000} value={feeData.totalFee} onValueChange={v => setFeeData({...feeData, totalFee: v})} /></div>
            <div><label className={labelClass}>할부 개월 (최대 10개월)</label><select className={inputClass} value={feeData.installments} onChange={e => setFeeData({...feeData, installments: Number(e.target.value)})}>{Array.from({length:10}).map((_,i) => <option key={i+1} value={i+1}>{i+1}개월</option>)}</select></div>
            <div><label className={labelClass}>납부 시작일</label><input type="date" className={inputClass} value={feeData.startDate} onChange={e => setFeeData({...feeData, startDate: e.target.value})} /></div>
        </div>
      </div>
      
      <div className="bg-slate-800/30 p-5 rounded-xl border border-slate-700">
        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" checked={feeLoanData.useFeeLoan} onChange={e => setFeeLoanData({...feeLoanData, useFeeLoan: e.target.checked})} className="w-5 h-5 rounded bg-slate-900 border-slate-600 text-blue-500 focus:ring-blue-500" />
          <span className="font-bold text-white">수임료 대출 이용</span>
        </label>
        {feeLoanData.useFeeLoan && (
            <div className="mt-4 pt-4 border-t border-slate-700 space-y-4 animate-fade-in">
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div><label className={labelClass}>대출금액 (원)</label><MoneyInput value={feeLoanData.amount} onValueChange={v => setFeeLoanData({...feeLoanData, amount: v})} /></div>
                    <div><label className={labelClass}>대출기간 (개월)</label><input type="number" className={inputClass} value={feeLoanData.term} onChange={e => setFeeLoanData({...feeLoanData, term: Number(e.target.value)})} /></div>
                    <div><label className={labelClass}>이자율 (%)</label><input type="number" step="0.1" className={inputClass} value={feeLoanData.interestRate} onChange={e => setFeeLoanData({...feeLoanData, interestRate: Number(e.target.value)})} /></div>
                    <div><label className={labelClass}>약정일</label><input type="date" className={inputClass} value={feeLoanData.contractDate} onChange={e => setFeeLoanData({...feeLoanData, contractDate: e.target.value})} /></div>
                    <div><label className={labelClass}>최초 상환일</label><input type="date" className={inputClass} value={feeLoanData.firstRepaymentDate} onChange={e => setFeeLoanData({...feeLoanData, firstRepaymentDate: e.target.value})} /></div>
                </div>
            </div>
        )}
      </div>
    </div>
  );

  const tabs = [
    { id: 1, label: '기본/사건', icon: UserIcon },
    { id: 2, label: '생계비/공제', icon: HeartPulse },
    { id: 3, label: '소득/직업', icon: Briefcase },
    { id: 4, label: '자산', icon: Home },
    { id: 5, label: '채무', icon: DollarSign },
    { id: 6, label: '메모/완료', icon: CheckSquare },
  ];

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <h1 className="text-3xl font-bold text-white mb-8 flex items-center gap-3">
        <FileText className="text-blue-500" size={32} />
        {isEditMode ? '상담 정보 수정' : '신규 상담 접수 (Intake)'}
      </h1>

      <div className="mb-8">
        <div className="flex justify-between relative">
          <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-800 -z-10 rounded-full"></div>
          {tabs.map((tab) => (
            <button key={tab.id} onClick={() => setActiveSection(tab.id)} className={`flex flex-col items-center gap-2 group`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 transition-all ${ activeSection === tab.id ? 'bg-blue-600 border-slate-950 text-white shadow-lg' : 'bg-slate-900 border-slate-950 text-slate-600'}`}>
                <tab.icon size={18} />
              </div>
              <span className={`text-xs font-medium ${activeSection === tab.id ? 'text-blue-400' : 'text-slate-500'}`}> {tab.label} </span>
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} id="intake-form">
        <div className="bg-slate-900 p-8 rounded-2xl shadow-xl border border-slate-800">
            {activeSection === 1 && renderSection1()}
            {activeSection === 2 && renderSection2()}
            {activeSection === 3 && renderSection3()}
            {activeSection === 4 && renderSection4()}
            {activeSection === 5 && renderSection5()}
            {activeSection === 6 && renderSection6()}
          
          <div className="mt-8 flex justify-between pt-6 border-t border-slate-800">
            <button type="button" onClick={() => setActiveSection(Math.max(1, activeSection - 1))} className={`px-6 py-3 rounded-xl font-bold transition-colors ${ activeSection === 1 ? 'text-slate-600 cursor-not-allowed' : 'text-slate-300 hover:bg-slate-800 hover:text-white' }`} disabled={activeSection === 1}> 이전 단계 </button>
            {activeSection < 6 ? (
              <button type="submit" className="px-8 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all flex items-center gap-2"> 다음 단계 <ArrowRight size={18} /> </button>
            ) : (
              <button type="submit" disabled={submitting} className="px-8 py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-all flex items-center gap-2"> {submitting ? <Loader2 className="animate-spin" /> : <CheckSquare />} {isEditMode ? '수정 완료' : '접수 완료 및 분석'} </button>
            )}
          </div>
        </div>
      </form>
      <ConfirmationModal isOpen={modalState.isOpen} title={modalState.title} message={modalState.message} onConfirm={modalState.onConfirm} onCancel={closeModal} confirmText={modalState.confirmText} isDestructive={modalState.isDestructive} />
    </div>
  );
};
