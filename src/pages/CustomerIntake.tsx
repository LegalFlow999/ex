
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Plus, Trash2, Calculator, ArrowRight, 
  User as UserIcon, // FIX: Aliased to prevent name collision with User type
  Briefcase, Home, DollarSign, FileText, MapPin, CreditCard, Calendar, HeartPulse, Scale, CheckSquare, Edit, AlertTriangle, Loader2, Edit2, XCircle, List, Lock
} from 'lucide-react';
import { DebtItem, AssetDetail, IntakeData, CaseType, Lead, IncomeSource, IncomeType, BusinessInfo, AssetType, AssetOwner, PayType, AppSettings, DebtType, FeeLoanInfo, ConsultationLog, CalendarEvent, User } from '../types';
import { submitIntake, updateIntake, fetchSettings, createCalendarEvent, fetchCalendarEvents, updateCaseStatus, deleteCalendarEvent } from '../services/api';
import { formatNumber, calculateManAge, detectJurisdiction, generateDateOptions, formatKoreanCurrency } from '../utils';
import MoneyInput from '../components/MoneyInput';
import { useAuth } from '../contexts/AuthContext';
import ConfirmationModal from '../components/ConfirmationModal';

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
    minorChildren: 0,
    minorChildrenFullRecognition: false,
    adultChildrenCount: 0,
    adultChildrenDetails: [] as { birthDate: string }[],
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

  const [debts, setDebts] = useState<DebtItem[]>([]);
  const [consultationLogs, setConsultationLogs] = useState<ConsultationLog[]>([]);
  const [newLogContent, setNewLogContent] = useState('');
  const [editingLog, setEditingLog] = useState<{ id: string; content: string } | null>(null);

  const [feeData, setFeeData] = useState({ totalFee: 0, installments: 1, startDate: new Date().toISOString().split('T')[0] });
  const [feeLoanData, setFeeLoanData] = useState<FeeLoanInfo>({ useFeeLoan: false, amount: 0, term: 1, contractDate: new Date().toISOString().split('T')[0], firstRepaymentDate: new Date().toISOString().split('T')[0], interestRate: 0 });

  const [modalState, setModalState] = useState({ isOpen: false, title: '', message: '', onConfirm: () => {}, isDestructive: false, confirmText: '확인' });
  const closeModal = () => setModalState({ ...modalState, isOpen: false });

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const s = await fetchSettings();
        setSettings(s);
        if (s.caseTypes.length > 0) {
            setClientData(prev => ({...prev, caseType: s.caseTypes[0].key as CaseType}))
        }
         if (s.dbVendors.length > 0) {
            setClientData(prev => ({...prev, dbVendor: s.dbVendors[0]}))
        }
      } catch (e) { console.error("Failed to load settings"); }
    };
    loadConfig();
  }, []);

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
  const removeAsset = (id: string) => {
    setAssets(assets.filter(a => a.id !== id));
  };
  
  const addDebt = () => {
    setDebts([...debts, { id: `debt-${Date.now()}`, creditor: '', principal: 0, interest: 0, type: 'unsecured', isGamblingOrLuxury: false, isRecent: false }]);
  };
  const removeDebt = (id: string) => {
    setDebts(debts.filter(d => d.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientData.name || !clientData.phone) {
      alert("필수 정보를 입력해주세요 (기본/사건 탭)");
      setActiveSection(1);
      return;
    }
    setSubmitting(true);
    try {
      const payload: IntakeData = {
        clientName: clientData.name,
        phoneNumber: clientData.phone,
        portalPassword: clientData.portalPassword,
        birthDate: formattedBirthDate,
        consultDate: clientData.consultDate,
        applyYear: clientData.applyYear,
        dbVendor: clientData.dbVendor,
        caseType: clientData.caseType,
        residence: clientData.residence,
        workplace: clientData.workplace,
        selectedCourt: clientData.selectedCourt || '기타지방법원',
        prevHistory: {
          exists: clientData.prevHistoryExists,
          caseNumber: clientData.prevCaseNumber,
          dischargeYear: clientData.prevDischargeYear
        },
        maritalStatus: familyData.maritalStatus,
        childSupportCost: familyData.childSupportCost,
        minorChildren: familyData.minorChildren,
        minorChildrenFullRecognition: familyData.minorChildrenFullRecognition,
        adultChildrenCount: familyData.adultChildrenCount,
        adultChildrenDetails: familyData.adultChildrenDetails,
        otherDependents: familyData.otherDependents,
        incomeSources: incomeSources,
        monthlyLivingCost: familyData.monthlyLivingCost,
        monthlyRent: familyData.monthlyRent,
        monthlyInsurance: familyData.monthlyInsurance,
        extraLivingCost: {
            utilities: familyData.expUtilities, education: familyData.expEducation,
            specialEducation: familyData.expSpecialEdu, medical: familyData.expMedical,
            other: familyData.expOther, highIncomeExtraLimit: familyData.expHighIncomeExtraLimit
        },
        specialCircumstances: {
          singleParent: clientData.isSingleParent, basicLivelihood: clientData.isBasicLivelihood,
          rentFraud: clientData.isRentFraud, severeDisability: clientData.isSevereDisability,
        },
        assets, debts, consultationLogs,
        feeTotal: feeData.totalFee, feeInstallments: feeData.installments, feeStartDate: feeData.startDate,
        feeLoanInfo: feeLoanData.useFeeLoan ? feeLoanData : undefined,
      };
      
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

  const renderSection1 = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-800/30 p-4 rounded-lg border border-slate-700/50 mb-2">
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
        
        <div className="md:col-span-2">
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

  const renderSection2 = () => ( <div /> ); // Placeholder
  const renderSection3 = () => ( <div /> ); // Placeholder
  const renderSection4 = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center"><h3 className="text-lg font-bold text-white">자산 목록</h3><button type="button" onClick={addAsset} className="text-sm bg-slate-800 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-700"><Plus size={16} /> 자산 추가</button></div>
      {assets.map((asset, idx) => (
        <div key={asset.id || idx} className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Asset inputs */}
          </div>
        </div>
      ))}
    </div>
  );
  const renderSection5 = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center"><h3 className="text-lg font-bold text-white">채무 목록</h3><button type="button" onClick={addDebt} className="text-sm bg-slate-800 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-700"><Plus size={16} /> 채권자 추가</button></div>
      {debts.map((debt, idx) => (
        <div key={debt.id || idx} className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
             {/* Debt inputs */}
            <button type="button" onClick={() => removeDebt(debt.id!)} className="md:col-span-2 p-3 text-red-500 hover:bg-red-900/20 rounded-lg"><Trash2 size={20} className="mx-auto"/></button>
          </div>
        </div>
      ))}
    </div>
  );
  const renderSection6 = () => ( <div /> ); // Placeholder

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

      <div className="bg-slate-900 p-8 rounded-2xl shadow-xl border border-slate-800">
        {activeSection === 1 && renderSection1()}
        {activeSection !== 1 && <div className="text-center text-slate-500 p-8">이전 단계에서 복구되었습니다.</div>}
        
        <div className="mt-8 flex justify-between pt-6 border-t border-slate-800">
          <button type="button" onClick={() => setActiveSection(Math.max(1, activeSection - 1))} className={`px-6 py-3 rounded-xl font-bold transition-colors ${ activeSection === 1 ? 'text-slate-600 cursor-not-allowed' : 'text-slate-300 hover:bg-slate-800 hover:text-white' }`} disabled={activeSection === 1}> 이전 단계 </button>
          {activeSection < 6 ? (
            <button type="button" onClick={() => setActiveSection(Math.min(6, activeSection + 1))} className="px-8 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all flex items-center gap-2"> 다음 단계 <ArrowRight size={18} /> </button>
          ) : (
            <button type="submit" form="intake-form" disabled={submitting} className="px-8 py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-all flex items-center gap-2"> {submitting ? <Calculator className="animate-spin" /> : <CheckSquare />} {isEditMode ? '수정 완료' : '접수 완료'} </button>
          )}
        </div>
      </div>
      <ConfirmationModal isOpen={modalState.isOpen} title={modalState.title} message={modalState.message} onConfirm={modalState.onConfirm} onCancel={closeModal} confirmText={modalState.confirmText} isDestructive={modalState.isDestructive} />
    </div>
  );
};
