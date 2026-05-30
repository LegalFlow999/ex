
import React, { useState, useEffect } from 'react';
import { fetchLeads, fetchUsers, assignLead, uploadLeads, fetchForms, createForm, updateForm, uploadLeadsFromImage, fetchSettings, createLead } from '../services/api';
import { Lead, User, FormConfig, FormField, ConsentItem, LandingPageConsents, LeadHistoryEvent, AppSettings, LeadFieldMapping, FormFieldType, LandingComponent } from '../types';
import { Briefcase, Upload, RefreshCw, Filter, ArrowRight, X, FileText, Plus, Trash2, Edit2, Copy, Check, UserPlus, Database, LayoutTemplate, Loader2, Image as ImageIcon, BarChart2, Eye, TrendingUp, Palette, ShieldCheck, Scale, History, FolderOpen, Save, ArrowLeft, Paintbrush, ListChecks, Goal, Phone, Calendar, Monitor, Smartphone, ExternalLink, Keyboard, Download, AlignCenter, AlignLeft, Type, ArrowUp, ArrowDown, GripVertical, BoxSelect, ALargeSmall } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { formatNumber } from '../utils';
import { useNavigate, Link } from 'react-router-dom';
import LandingPage from './LandingPage';

export const LeadManagementPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'leads' | 'forms'>('leads');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [forms, setForms] = useState<FormConfig[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isImageUploading, setIsImageUploading] = useState(false);
  const [historyTooltip, setHistoryTooltip] = useState<{ leadId: string; x: number; y: number } | null>(null);

  // Form Builder State
  const [isEditingForm, setIsEditingForm] = useState(false);
  const [currentForm, setCurrentForm] = useState<FormConfig | null>(null);
  const [formEditorTab, setFormEditorTab] = useState<'layout' | 'design' | 'fields' | 'legal' | 'marketing'>('layout');
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [isSaving, setIsSaving] = useState(false);
  
  // Manual Lead Add State
  const [isManualAddOpen, setIsManualAddOpen] = useState(false);
  const [newLead, setNewLead] = useState({ clientName: '', phone: '', estimatedDebt: 0, region: '', notes: '' });

  const { isAdmin, user: currentUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, [activeTab]);
  
  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'leads') {
        const [leadsData, usersData, settingsData] = await Promise.all([
          fetchLeads(),
          isAdmin ? fetchUsers() : Promise.resolve([]),
          fetchSettings()
        ]);
        
        const visibleLeads = isAdmin ? leadsData : leadsData.filter(l => l.assigneeId === currentUser?.id);
        setLeads(visibleLeads);
        setSettings(settingsData);
        
        if (isAdmin) {
            setUsers(usersData.filter(u => u.status === 'approved'));
        }
      } else if (activeTab === 'forms') {
        const formsData = await fetchForms();
        setForms(formsData);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const filteredLeads = leads.filter(l => filterStatus === 'all' || l.status === filterStatus);

  const handleAssign = async (userId: string) => {
    if (!selectedLeadId) return;
    const assignee = users.find(u => u.id === userId);
    if (!assignee) return;
    
    await assignLead(selectedLeadId, userId, assignee.name);
    
    setSelectedLeadId(null);
    loadData();
  };
  
  const handleSingleAssignClick = (leadId: string) => setSelectedLeadId(leadId);
  
  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLead.clientName || !newLead.phone) {
        alert('고객명과 연락처는 필수입니다.');
        return;
    }
    try {
        await createLead({ ...newLead, source: 'manual' });
        alert('새로운 DB가 등록되었습니다.');
        setIsManualAddOpen(false);
        setNewLead({ clientName: '', phone: '', estimatedDebt: 0, region: '', notes: '' });
        loadData();
    } catch (e) {
        alert('등록 중 오류가 발생했습니다.');
    }
  };
  
  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
          const csv = event.target?.result as string;
          const lines = csv.split('\n').filter(line => line.trim() !== '');
          if (lines.length === 0) {
            alert('파일에 데이터가 없습니다.');
            setIsUploading(false);
            return;
          }
          // Assuming CSV format: Name, Phone, Debt, Region, Notes
          const leadsToCreate: Partial<Lead>[] = lines.slice(1).map((line): Partial<Lead> | null => { // slice(1) to skip header
            const values = line.split(',');
            if (values.length < 2) return null;
            return { 
              clientName: values[0]?.trim(), 
              phone: values[1]?.trim(), 
              estimatedDebt: parseInt(values[2]?.trim() || '0', 10), 
              region: values[3]?.trim(), 
              notes: values[4]?.trim() 
            };
          }).filter((lead): lead is Partial<Lead> => lead !== null && !!lead.clientName && !!lead.phone);

          const count = await uploadLeads(leadsToCreate);
          alert(`${count}건의 DB가 엑셀에서 업로드되었습니다.`);
          loadData();
      } catch (e) {
          console.error(e);
          alert('엑셀 업로드 중 오류가 발생했습니다.');
      } finally {
          setIsUploading(false);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };


  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImageUploading(true);

    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const base64String = (reader.result as string).split(',')[1];
        const mimeType = file.type;
        const count = await uploadLeadsFromImage(base64String, mimeType);
        alert(`${count}건의 DB가 이미지에서 추출되어 업로드되었습니다.`);
        loadData();
      } catch (error) {
        alert(`이미지에서 DB를 추출하는 데 실패했습니다: ${(error as Error).message}`);
      } finally {
        setIsImageUploading(false);
        if(e.target) e.target.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const handleStartConsult = (lead: Lead) => navigate('/intake', { state: { lead } });
  const showHistory = (e: React.MouseEvent, lead: Lead) => setHistoryTooltip({ leadId: lead.id, x: e.clientX, y: e.clientY });
  const hideHistory = () => setHistoryTooltip(null);

  const handleCreateForm = () => {
    const newForm: FormConfig = {
      id: `form-${Date.now()}`,
      title: '새로운 마케팅 캠페인',
      description: '캠페인 설명',
      fields: [
        { id: 'f1', label: '성함', type: 'text', required: true, mapping: 'clientName', placeholder: '이름을 입력하세요' },
        { id: 'f2', label: '연락처', type: 'tel', required: true, mapping: 'phone', placeholder: '연락처를 입력하세요' },
      ],
      isActive: true,
      createdAt: new Date().toISOString(),
      stats: { views: 0, conversions: 0 },
      design: {
        heroTitle: "빚, 더 이상 혼자 고민하지 마세요",
        heroSubtitle: "신속하고 정확한 진단으로 새로운 시작을 도와드립니다.",
        themeColor: "#2563eb",
        features: [
            { icon: "ShieldCheck", title: "100% 비밀보장", desc: "모든 상담 내용은 철저히 비밀이 보장됩니다." },
            { icon: "Scale", title: "전문가 상담", desc: "경험 많은 전문가가 직접 상담을 진행합니다." },
            { icon: "TrendingUp", title: "높은 인가율", desc: "수많은 성공사례로 증명된 노하우를 제공합니다." }
        ],
        detailImages: [],
        detailText: "",
        consents: {
            terms: { active: true, required: true, label: "이용약관 동의", text: "제1조 (목적) 이 약관은..." },
            privacy: { active: true, required: true, label: "개인정보 수집 이용 동의", text: "1. 수집하는 개인정보 항목..." },
            marketing: { active: true, required: false, label: "광고성 정보 수신 동의 (선택)", text: "이벤트 및 마케팅 정보를 수신합니다..." },
            thirdParty: { active: false, required: false, label: "개인정보 제3자 제공 동의 (선택)", text: "제3자 제공 내용..." }
        },
        formStyle: 'static',
        floatingButtonText: '무료 상담신청',
        pixels: { facebook: '', google: '', kakao: '', tiktok: '' },
        componentOrder: ['hero', 'features', 'details', 'form'],
        heroAlignment: 'text-center',
        heroSize: 'text-5xl md:text-6xl',
        featuresLayout: 'grid',
        // Default Form Styles
        formInputStyle: 'box',
        formLabelStyle: 'top',
        formBorderRadius: 'md',
        submitButtonText: '무료 진단 결과 보기',
        submitButtonColor: '#2563eb',
        submitButtonTextColor: '#ffffff',
      }
    };
    setCurrentForm(newForm);
    setIsEditingForm(true);
    setFormEditorTab('layout');
  };

  const handleEditForm = (form: FormConfig) => {
    // Deep copy and ensure all nested objects exist to prevent errors
    const deepCopy = JSON.parse(JSON.stringify(form));
    deepCopy.design = {
        heroImage: '',
        heroTitle: '헤드라인을 입력하세요',
        heroSubtitle: '서브 카피를 입력하세요',
        themeColor: '#2563eb',
        features: [{ icon: "ShieldCheck", title: "특징 1", desc: "설명 1" }, { icon: "Scale", title: "특징 2", desc: "설명 2" }, { icon: "TrendingUp", title: "특징 3", desc: "설명 3" }],
        detailImages: [],
        detailText: '',
        consents: {
            terms: { active: true, required: true, label: "이용약관 동의", text: "" },
            privacy: { active: true, required: true, label: "개인정보 수집 이용 동의", text: "" },
            marketing: { active: false, required: false, label: "광고성 정보 수신 동의", text: "" },
            thirdParty: { active: false, required: false, label: "개인정보 제3자 제공 동의", text: "" }
        },
        formStyle: 'static',
        floatingButtonText: '상담신청',
        pixels: { facebook: '', google: '', kakao: '', tiktok: '' },
        componentOrder: ['hero', 'features', 'details', 'form'],
        heroAlignment: 'text-center',
        heroSize: 'text-5xl md:text-6xl',
        featuresLayout: 'grid',
        formInputStyle: 'box',
        formLabelStyle: 'top',
        formBorderRadius: 'md',
        submitButtonText: '무료 진단 결과 보기',
        submitButtonColor: '#2563eb',
        submitButtonTextColor: '#ffffff',
        ...deepCopy.design
    };
    if (!deepCopy.stats) deepCopy.stats = { views: 0, conversions: 0 };
    setCurrentForm(deepCopy);
    setIsEditingForm(true);
    setFormEditorTab('layout');
  };

  const handleSaveForm = async () => {
    if (!currentForm) {
      alert('저장할 데이터가 없습니다.');
      return;
    }
    setIsSaving(true);
    try {
        const isNew = !forms.some(f => f.id === currentForm.id);
        const success = await (isNew ? createForm(currentForm) : updateForm(currentForm.id, currentForm));
        
        if (success) {
            alert('랜딩페이지가 성공적으로 저장되었습니다.');
            setIsEditingForm(false);
            setCurrentForm(null);
            loadData();
        } else {
            alert('랜딩페이지 저장에 실패했습니다.');
        }
    } catch (e) {
        console.error("Error saving form:", e);
        alert('저장 중 오류가 발생했습니다.');
    } finally {
        setIsSaving(false);
    }
  };

  const addField = () => {
    if (!currentForm) return;
    const newField: FormField = { id: `f-${Date.now()}`, label: '새 항목', type: 'text', required: false, mapping: 'notes' };
    setCurrentForm({ ...currentForm, fields: [...currentForm.fields, newField] });
  };

  const removeField = (idx: number) => {
    if (!currentForm) return;
    setCurrentForm({ ...currentForm, fields: currentForm.fields.filter((_, i) => i !== idx) });
  };
  
  const updateField = (idx: number, key: keyof FormField, value: any) => {
    if (!currentForm) return;
    const newFields = [...currentForm.fields];
    newFields[idx] = { ...newFields[idx], [key]: value };
    setCurrentForm({ ...currentForm, fields: newFields });
  };

  const updateDesign = (key: string, value: any) => {
      if (!currentForm || !currentForm.design) return;
      setCurrentForm({ ...currentForm, design: { ...currentForm.design, [key]: value } });
  };
  
  const moveComponentOrder = (index: number, direction: 'up' | 'down') => {
    if (!currentForm?.design?.componentOrder) return;
    const newOrder = [...currentForm.design.componentOrder];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newOrder.length) return;
    [newOrder[index], newOrder[targetIndex]] = [newOrder[targetIndex], newOrder[index]];
    updateDesign('componentOrder', newOrder);
  };
  
  const updatePixel = (key: 'facebook' | 'google' | 'kakao' | 'tiktok', value: string) => {
    if (!currentForm?.design?.pixels) return;
    setCurrentForm({ ...currentForm, design: { ...currentForm.design, pixels: {...currentForm.design.pixels, [key]: value} } });
  };
  
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, field: 'heroImage' | 'detailImages') => {
      const file = e.target.files?.[0];
      if (!file || !currentForm?.design) return;
      
      const reader = new FileReader();
      reader.onloadend = () => {
          if (field === 'heroImage') {
              updateDesign('heroImage', reader.result as string);
          } else {
              if ((currentForm.design.detailImages?.length || 0) >= 20) {
                  alert('상세 이미지는 최대 20개까지 추가할 수 있습니다.');
                  return;
              }
              const newImages = [...(currentForm.design.detailImages || []), reader.result as string];
              updateDesign('detailImages', newImages);
          }
      };
      reader.readAsDataURL(file);
      e.target.value = '';
  };
  
  const removeDetailImage = (index: number) => {
      if (!currentForm?.design?.detailImages) return;
      const newImages = currentForm.design.detailImages.filter((_, i) => i !== index);
      updateDesign('detailImages', newImages);
  };
  
  const updateFeature = (idx: number, key: string, value: string) => {
      if (!currentForm?.design?.features) return;
      const newFeatures = [...currentForm.design.features];
      newFeatures[idx] = { ...newFeatures[idx], [key]: value };
      updateDesign('features', newFeatures);
  };

  const updateConsent = (type: keyof LandingPageConsents, key: keyof ConsentItem, value: any) => {
      if (!currentForm?.design?.consents) return;
      const newConsents = JSON.parse(JSON.stringify(currentForm.design.consents));
      newConsents[type][key] = value;
      updateDesign('consents', newConsents);
  };

  const copyFormLink = (formId: string) => {
    const url = `${window.location.origin}${window.location.pathname}#/landing?formId=${formId}`;
    navigator.clipboard.writeText(url);
    alert('랜딩페이지 링크가 복사되었습니다.');
  };

  const getStatusBadge = (status: string) => {
    if (!settings) return null;
    const statusConfig = [...settings.statusConfig.preContract, ...settings.statusConfig.postContract].find(s => s.key === status);
    return <span className={`px-2 py-1 rounded text-xs font-medium text-white ${statusConfig?.color || 'bg-slate-700'}`}>{statusConfig?.label || status}</span>;
  };

  const editorInputClass = "w-full p-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:ring-2 focus:ring-blue-500 outline-none";
  const editorLabelClass = "text-xs text-slate-500 mb-1 block font-bold uppercase";
  const editorSectionClass = "space-y-4 p-4 bg-slate-950 rounded-lg border border-slate-800";

  const leadFieldMappingOptions: { value: LeadFieldMapping; label: string }[] = [
    { value: 'clientName', label: '고객명' }, { value: 'phone', label: '연락처' },
    { value: 'estimatedDebt', label: '예상 부채' }, { value: 'estimatedIncome', label: '예상 소득' },
    { value: 'region', label: '지역' }, { value: 'notes', label: '메모' },
  ];
  
  const formFieldTypeOptions: { value: FormFieldType; label: string }[] = [
      { value: 'text', label: '한 줄 텍스트' }, { value: 'tel', label: '전화번호' },
      { value: 'number', label: '숫자' }, { value: 'textarea', label: '여러 줄 텍스트' },
      { value: 'select', label: '드롭다운 선택' }, { value: 'radio', label: '단일 선택 (라디오)' },
  ];
  
  if (isEditingForm && currentForm) {
      const componentLabels: Record<LandingComponent, string> = {
          hero: '헤드라인',
          features: '특장점',
          details: '상세정보',
          form: '입력폼',
      };

      return (
        <div className="fixed inset-0 bg-slate-950 z-40 flex flex-col">
          {/* Editor rendering logic (same as previous) */}
          <header className="flex-shrink-0 bg-slate-900 border-b border-slate-800 p-4 flex justify-between items-center">
              <button onClick={() => setIsEditingForm(false)} className="flex items-center gap-2 text-slate-300 hover:text-white"><ArrowLeft size={18} /> 목록으로</button>
              <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-400">미리보기:</span>
                  <div className="flex bg-slate-800 p-1 rounded-lg">
                      <button onClick={() => setPreviewMode('desktop')} className={`p-1.5 rounded ${previewMode === 'desktop' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}><Monitor size={16}/></button>
                      <button onClick={() => setPreviewMode('mobile')} className={`p-1.5 rounded ${previewMode === 'mobile' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}><Smartphone size={16}/></button>
                  </div>
              </div>
              <button onClick={handleSaveForm} disabled={isSaving} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors w-28 disabled:opacity-50">
                {isSaving ? <Loader2 size={16} className="animate-spin"/> : <Save size={16}/>} 
                {isSaving ? '저장 중...' : '저장'}
              </button>
          </header>
          <div className="flex-1 flex overflow-hidden">
             {/* ... Editor Sidebar and Preview content (same as previous) ... */}
              <aside className="w-[450px] bg-slate-900 border-r border-slate-800 flex flex-col overflow-hidden">
                  <div className="flex-shrink-0 flex p-2 bg-slate-950 border-b border-slate-800 gap-1">
                      <button onClick={() => setFormEditorTab('layout')} className={`flex-1 text-sm p-2 rounded-md flex items-center justify-center gap-2 ${formEditorTab === 'layout' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}><LayoutTemplate size={14}/> 레이아웃</button>
                      <button onClick={() => setFormEditorTab('design')} className={`flex-1 text-sm p-2 rounded-md flex items-center justify-center gap-2 ${formEditorTab === 'design' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}><Paintbrush size={14}/> 컨텐츠</button>
                      <button onClick={() => setFormEditorTab('fields')} className={`flex-1 text-sm p-2 rounded-md flex items-center justify-center gap-2 ${formEditorTab === 'fields' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}><ListChecks size={14}/> 입력폼</button>
                      <button onClick={() => setFormEditorTab('legal')} className={`flex-1 text-sm p-2 rounded-md flex items-center justify-center gap-2 ${formEditorTab === 'legal' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}><Scale size={14}/> 약관</button>
                      <button onClick={() => setFormEditorTab('marketing')} className={`flex-1 text-sm p-2 rounded-md flex items-center justify-center gap-2 ${formEditorTab === 'marketing' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}><Goal size={14}/> 마케팅</button>
                  </div>
                  <div className="flex-1 p-6 overflow-y-auto custom-scrollbar space-y-6">
                    {/* ... (Existing editor content) ... */}
                    {formEditorTab === 'layout' && (
                        <>
                           <div className={editorSectionClass}>
                               <h4 className="font-bold text-white">컴포넌트 순서</h4>
                               <div className="space-y-2">
                                  {currentForm.design?.componentOrder?.map((key, index) => (
                                      <div key={key} className="flex items-center justify-between bg-slate-900 p-2 rounded-lg">
                                        <div className="flex items-center gap-2">
                                           <GripVertical size={16} className="text-slate-500" />
                                           <span className="text-sm text-slate-300">{componentLabels[key]}</span>
                                        </div>
                                        <div className="flex gap-1">
                                            <button onClick={() => moveComponentOrder(index, 'up')} disabled={index === 0} className="p-1 disabled:opacity-30"><ArrowUp size={16}/></button>
                                            <button onClick={() => moveComponentOrder(index, 'down')} disabled={index === (currentForm.design?.componentOrder?.length || 0) - 1} className="p-1 disabled:opacity-30"><ArrowDown size={16}/></button>
                                        </div>
                                      </div>
                                  ))}
                               </div>
                           </div>
                           <div className={editorSectionClass}>
                               <h4 className="font-bold text-white">헤드라인 스타일</h4>
                               <div className="grid grid-cols-2 gap-4">
                                   <div>
                                       <label className={editorLabelClass}>정렬</label>
                                       <div className="flex gap-1 bg-slate-900 p-1 rounded-lg">
                                           <button onClick={() => updateDesign('heroAlignment', 'text-left')} className={`flex-1 p-2 rounded ${currentForm.design?.heroAlignment === 'text-left' ? 'bg-blue-600' : ''}`}><AlignLeft size={16}/></button>
                                           <button onClick={() => updateDesign('heroAlignment', 'text-center')} className={`flex-1 p-2 rounded ${currentForm.design?.heroAlignment === 'text-center' ? 'bg-blue-600' : ''}`}><AlignCenter size={16}/></button>
                                       </div>
                                   </div>
                                   <div>
                                       <label className={editorLabelClass}>크기</label>
                                       <div className="flex gap-1 bg-slate-900 p-1 rounded-lg">
                                           <button onClick={() => updateDesign('heroSize', 'text-4xl md:text-5xl')} className={`flex-1 p-2 rounded ${currentForm.design?.heroSize === 'text-4xl md:text-5xl' ? 'bg-blue-600' : ''}`}><Type size={14}/></button>
                                           <button onClick={() => updateDesign('heroSize', 'text-5xl md:text-6xl')} className={`flex-1 p-2 rounded ${currentForm.design?.heroSize === 'text-5xl md:text-6xl' ? 'bg-blue-600' : ''}`}><Type size={18}/></button>
                                       </div>
                                   </div>
                               </div>
                           </div>
                           <div className={editorSectionClass}>
                                <h4 className="font-bold text-white">특장점 섹션 스타일</h4>
                                <div className="flex gap-1 bg-slate-900 p-1 rounded-lg">
                                    <button onClick={() => updateDesign('featuresLayout', 'grid')} className={`flex-1 text-sm p-2 rounded ${currentForm.design?.featuresLayout === 'grid' ? 'bg-blue-600' : ''}`}>그리드 (3열)</button>
                                    <button onClick={() => updateDesign('featuresLayout', 'list')} className={`flex-1 text-sm p-2 rounded ${currentForm.design?.featuresLayout === 'list' ? 'bg-blue-600' : ''}`}>리스트 (1열)</button>
                                </div>
                           </div>
                        </>
                    )}
                    {formEditorTab === 'design' && (
                       <>
                         <div className={editorSectionClass}>
                           <h4 className="font-bold text-white">캠페인 정보</h4>
                           <div><label className={editorLabelClass}>캠페인명</label><input type="text" className={editorInputClass} value={currentForm.title} onChange={e => setCurrentForm({...currentForm, title: e.target.value})} /></div>
                         </div>
                         <div className={editorSectionClass}>
                           <h4 className="font-bold text-white">헤드라인 영역</h4>
                           <div><label className={editorLabelClass}>메인 카피</label><textarea className={editorInputClass} value={currentForm.design?.heroTitle} onChange={e => updateDesign('heroTitle', e.target.value)} rows={2}/></div>
                           <div><label className={editorLabelClass}>서브 카피</label><textarea className={editorInputClass} value={currentForm.design?.heroSubtitle} onChange={e => updateDesign('heroSubtitle', e.target.value)} rows={3}/></div>
                         </div>
                         
                         {/* NEW: Input Field Design Section */}
                         <div className={editorSectionClass}>
                            <h4 className="font-bold text-white flex items-center gap-2"><BoxSelect size={16}/> 입력 필드 디자인</h4>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className={editorLabelClass}>스타일</label>
                                    <select className={editorInputClass} value={currentForm.design?.formInputStyle || 'box'} onChange={e => updateDesign('formInputStyle', e.target.value)}>
                                        <option value="box">박스형 (기본)</option>
                                        <option value="underline">밑줄형 (모던)</option>
                                        <option value="filled">배경형 (강조)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={editorLabelClass}>라벨 위치</label>
                                    <select className={editorInputClass} value={currentForm.design?.formLabelStyle || 'top'} onChange={e => updateDesign('formLabelStyle', e.target.value)}>
                                        <option value="top">상단 (기본)</option>
                                        <option value="inside">내부 (플로팅)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={editorLabelClass}>모서리 둥글기</label>
                                    <select className={editorInputClass} value={currentForm.design?.formBorderRadius || 'md'} onChange={e => updateDesign('formBorderRadius', e.target.value)}>
                                        <option value="none">직각</option>
                                        <option value="sm">조금 둥글게</option>
                                        <option value="md">중간</option>
                                        <option value="lg">많이 둥글게</option>
                                        <option value="full">완전 둥글게</option>
                                    </select>
                                </div>
                            </div>
                            <div className="pt-2 border-t border-slate-800 mt-2">
                                <label className={editorLabelClass}>제출 버튼 설정</label>
                                <div className="space-y-2">
                                    <input type="text" className={editorInputClass} value={currentForm.design?.submitButtonText || '무료 진단 결과 보기'} onChange={e => updateDesign('submitButtonText', e.target.value)} placeholder="버튼 텍스트" />
                                    <div className="flex gap-2">
                                        <div className="flex-1">
                                            <label className="text-[10px] text-slate-500 mb-1 block">배경색</label>
                                            <input type="color" className="w-full h-8 rounded" value={currentForm.design?.submitButtonColor || '#2563eb'} onChange={e => updateDesign('submitButtonColor', e.target.value)} />
                                        </div>
                                        <div className="flex-1">
                                            <label className="text-[10px] text-slate-500 mb-1 block">글자색</label>
                                            <input type="color" className="w-full h-8 rounded" value={currentForm.design?.submitButtonTextColor || '#ffffff'} onChange={e => updateDesign('submitButtonTextColor', e.target.value)} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                         </div>

                         <div className={editorSectionClass}>
                            <h4 className="font-bold text-white">시각 요소</h4>
                            <div><label className={editorLabelClass}>배경 이미지</label><input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'heroImage')} className="text-xs file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-slate-700 file:text-slate-300"/></div>
                            <div><label className={editorLabelClass}>테마 컬러</label><input type="color" className="w-full h-8 p-0 border-none rounded" value={currentForm.design?.themeColor} onChange={e => updateDesign('themeColor', e.target.value)}/></div>
                         </div>
                         <div className={editorSectionClass}>
                             <h4 className="font-bold text-white">상세 정보 (이미지/텍스트)</h4>
                             <div><label className={editorLabelClass}>상세 텍스트</label><textarea className={editorInputClass} value={currentForm.design?.detailText} onChange={e => updateDesign('detailText', e.target.value)} rows={6}/></div>
                             <div>
                                 <label className={editorLabelClass}>상세 이미지 (최대 20개)</label>
                                 <div className="grid grid-cols-3 gap-2">
                                     {currentForm.design?.detailImages?.map((img, i) => (
                                         <div key={i} className="relative group"><img src={img} className="w-full h-20 object-cover rounded"/><button onClick={() => removeDetailImage(i)} className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100"><X size={12}/></button></div>
                                     ))}
                                     {(!currentForm.design?.detailImages || currentForm.design.detailImages.length < 20) && (
                                        <label htmlFor="detail-image-upload" className="w-full h-20 bg-slate-900 border-2 border-dashed border-slate-700 rounded flex items-center justify-center cursor-pointer hover:border-blue-500"><Plus size={20} className="text-slate-600"/></label>
                                     )}
                                 </div>
                                  <input type="file" id="detail-image-upload" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, 'detailImages')} />
                             </div>
                         </div>
                         <div className={editorSectionClass}>
                            <h4 className="font-bold text-white">특장점 섹션 (3개)</h4>
                            {currentForm.design?.features.map((feat, i) => (
                                <div key={i} className="space-y-2 border-b border-slate-800 pb-2">
                                  <input type="text" placeholder={`특장점 ${i+1}`} className={editorInputClass} value={feat.title} onChange={e => updateFeature(i, 'title', e.target.value)} />
                                  <input type="text" placeholder={`설명 ${i+1}`} className={editorInputClass} value={feat.desc} onChange={e => updateFeature(i, 'desc', e.target.value)} />
                                </div>
                            ))}
                         </div>
                       </>
                    )}
                    {formEditorTab === 'fields' && (
                        <div className="space-y-3">
                           <div className="flex justify-between items-center"><h4 className="font-bold text-white">입력 필드 구성</h4><button onClick={addField} className="text-xs bg-blue-600 px-2 py-1 rounded">+ 필드 추가</button></div>
                           {currentForm.fields.map((field, idx) => (
                             <div key={field.id} className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
                                <div className="flex justify-between items-center"><label className={editorLabelClass}>필드 #{idx+1}</label><button onClick={() => removeField(idx)}><Trash2 size={14} className="text-slate-600 hover:text-red-500"/></button></div>
                                <div className="grid grid-cols-2 gap-2">
                                  <div><label className={editorLabelClass}>라벨</label><input type="text" className={editorInputClass} value={field.label} onChange={e => updateField(idx, 'label', e.target.value)}/></div>
                                  <div><label className={editorLabelClass}>타입</label><select className={editorInputClass} value={field.type} onChange={e => updateField(idx, 'type', e.target.value as FormFieldType)}>{formFieldTypeOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select></div>
                                </div>
                                <div className="grid grid-cols-2 gap-2 items-end">
                                   <div><label className={editorLabelClass}>매핑</label><select className={editorInputClass} value={field.mapping} onChange={e => updateField(idx, 'mapping', e.target.value as LeadFieldMapping)}>{leadFieldMappingOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select></div>
                                   <label className="flex items-center gap-2"><input type="checkbox" checked={field.required} onChange={e => updateField(idx, 'required', e.target.checked)} className="rounded bg-slate-800 border-slate-600"/> <span className="text-xs text-slate-300">필수 입력</span></label>
                                </div>
                                {(field.type === 'select' || field.type === 'radio') && (
                                    <div><label className={editorLabelClass}>옵션 (쉼표로 구분)</label><input type="text" className={editorInputClass} value={field.options?.join(',')} onChange={e => updateField(idx, 'options', e.target.value.split(','))}/></div>
                                )}
                             </div>
                           ))}
                        </div>
                    )}
                    {formEditorTab === 'legal' && (
                        <div className="space-y-6">
                            {(Object.keys(currentForm.design!.consents!) as Array<keyof LandingPageConsents>).map(key => {
                                const consent = currentForm.design!.consents![key];
                                return (
                                <div key={key} className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                                    <div className="flex justify-between items-center mb-2">
                                        <input type="text" value={consent.label} onChange={(e) => updateConsent(key, 'label', e.target.value)} className="font-bold text-white bg-transparent outline-none flex-1"/>
                                        <div className="flex gap-4">
                                            <label className="flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={consent.active} onChange={e => updateConsent(key, 'active', e.target.checked)} /> 활성화</label>
                                            <label className="flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={consent.required} onChange={e => updateConsent(key, 'required', e.target.checked)} /> 필수</label>
                                        </div>
                                    </div>
                                    <textarea className={editorInputClass} value={consent.text} onChange={e => updateConsent(key, 'text', e.target.value)} rows={5}/>
                                </div>
                                )
                            })}
                        </div>
                    )}
                    {formEditorTab === 'marketing' && (
                         <div className="space-y-4">
                            <h4 className="font-bold text-white">마케팅 픽셀 설정</h4>
                            <div><label className={editorLabelClass}>페이스북 픽셀 ID</label><input type="text" className={editorInputClass} value={currentForm.design?.pixels?.facebook} onChange={e => updatePixel('facebook', e.target.value)}/></div>
                            <div><label className={editorLabelClass}>구글 애널리틱스 ID</label><input type="text" className={editorInputClass} value={currentForm.design?.pixels?.google} onChange={e => updatePixel('google', e.target.value)}/></div>
                         </div>
                    )}
                  </div>
              </aside>
              <main className="flex-1 bg-slate-950 flex items-center justify-center p-8 overflow-auto">
                 <div className={`${previewMode === 'mobile' ? 'w-[375px] h-[750px]' : 'w-full h-full'} relative bg-white rounded-md shadow-2xl overflow-hidden transition-all`}>
                    <div className="w-full h-full overflow-y-auto custom-scrollbar">
                       {isEditingForm && <LandingPage key={JSON.stringify(currentForm)} mockConfig={currentForm} />}
                    </div>
                 </div>
              </main>
          </div>
        </div>
      );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20 relative">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-sm">
        <div className="flex-1">
          {isAdmin && (
            <div className="flex bg-slate-800 p-1 rounded-lg w-full md:w-fit">
              <button onClick={() => setActiveTab('leads')} className={`flex-1 md:flex-initial flex items-center gap-2 px-4 py-2 rounded-md text-sm font-bold ${activeTab === 'leads' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}>
                <Database size={16} /> 영업 DB
              </button>
              <button onClick={() => setActiveTab('forms')} className={`flex-1 md:flex-initial flex items-center gap-2 px-4 py-2 rounded-md text-sm font-bold ${activeTab === 'forms' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}>
                <LayoutTemplate size={16} /> 랜딩페이지
              </button>
            </div>
          )}
        </div>
        
        {activeTab === 'leads' && (
           <div className="flex gap-2 w-full md:w-auto">
            {isAdmin && (
                <>
                  <button onClick={() => setIsManualAddOpen(true)} className="flex items-center gap-2 px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-medium"><Keyboard size={16} /> 수기입력</button>
                  <label className="flex items-center gap-2 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium cursor-pointer">
                    <Upload size={16} /> 엑셀 업로드
                    <input type="file" className="hidden" accept=".csv" onChange={handleExcelUpload} disabled={isUploading} />
                  </label>
                  <label className="flex items-center gap-2 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium cursor-pointer">
                    <ImageIcon size={16} /> Gemini 분석
                    <input type="file" className="hidden" accept="image/*" onChange={handleImageFileUpload} disabled={isImageUploading} />
                  </label>
                  {(isUploading || isImageUploading) && <Loader2 className="animate-spin text-white" />}
                </>
            )}
             <button onClick={loadData} className="p-2.5 bg-slate-800 hover:bg-slate-700 rounded-lg"><RefreshCw size={16} /></button>
           </div>
        )}
        {activeTab === 'forms' && (
            <button onClick={handleCreateForm} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold">
              <Plus size={16} /> 새 랜딩페이지 만들기
            </button>
        )}
      </div>
      
      {activeTab === 'leads' && (
        <div className="bg-slate-900 rounded-xl border border-slate-800 shadow-lg overflow-hidden">
            <div className="p-4 border-b border-slate-800"><h3 className="font-bold text-lg text-white">DB 리스트</h3></div>
            
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-950 text-slate-400">
                  <tr>
                    <th className="px-6 py-4 font-bold">고객명</th>
                    <th className="px-6 py-4 font-bold">연락처</th>
                    <th className="px-6 py-4 font-bold">유입 경로</th>
                    <th className="px-6 py-4 font-bold">상태</th>
                    <th className="px-6 py-4 font-bold">담당자</th>
                    <th className="px-6 py-4 font-bold">예상 부채</th>
                    <th className="px-6 py-4 font-bold text-right">관리 / 작업</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {loading ? (
                    <tr><td colSpan={7} className="p-16 text-center text-slate-500"><Loader2 className="animate-spin mx-auto" /></td></tr>
                  ) : filteredLeads.length === 0 ? (
                    <tr><td colSpan={7} className="p-16 text-center text-slate-500">조회된 영업 DB가 없습니다.</td></tr>
                  ) : (
                    filteredLeads.map(lead => (
                      <tr key={lead.id} className={'hover:bg-slate-800/50 transition-colors'}>
                        <td className="px-6 py-4 font-medium text-white flex items-center gap-2">
                          {lead.clientName}
                          {lead.history && lead.history.length > 0 && (
                            <History
                                size={14}
                                className="text-slate-500 cursor-pointer hover:text-blue-400"
                                onMouseEnter={e => showHistory(e, lead)}
                                onMouseLeave={hideHistory}
                            />
                          )}
                        </td>
                        <td className="px-6 py-4 text-slate-400">{lead.phone}</td>
                        <td className="px-6 py-4">
                          <span className={`text-xs px-2 py-1 rounded border ${lead.source === 'landing_page' ? 'bg-indigo-900/30 text-indigo-300 border-indigo-800' : 'bg-slate-800 text-slate-400 border-slate-700'}`}>
                            {lead.source === 'landing_page' ? '온라인광고' : lead.source === 'excel' ? '엑셀업로드' : '수기입력'}
                          </span>
                        </td>
                        <td className="px-6 py-4">{getStatusBadge(lead.status)}</td>
                        <td className="px-6 py-4 text-slate-300">
                          {lead.assigneeName ? (
                            <div className="flex items-center gap-1.5">
                              <div className="w-5 h-5 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-white">
                                {lead.assigneeName[0]}
                              </div>
                              {lead.assigneeName}
                            </div>
                          ) : '-'}
                        </td>
                        <td className="px-6 py-4 text-slate-400 font-mono">
                          {lead.estimatedDebt ? formatNumber(lead.estimatedDebt) : '-'}원
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end items-center gap-2">
                            {isAdmin && (
                                <>
                                  {lead.assigneeId === undefined && (
                                    <button 
                                      onClick={() => handleSingleAssignClick(lead.id)}
                                      className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold shadow-sm transition-colors"
                                    >
                                      <UserPlus size={14} /> 배정
                                    </button>
                                  )}
                                  {lead.assigneeId !== undefined && (
                                    <button
                                      onClick={() => handleSingleAssignClick(lead.id)}
                                      className="flex items-center gap-1 px-3 py-1.5 bg-yellow-900/50 hover:bg-yellow-900/70 text-yellow-300 rounded text-xs font-bold border border-yellow-800/50 transition-colors"
                                    >
                                      <RefreshCw size={14} /> 재배정
                                    </button>
                                  )}
                                </>
                            )}
                            {(isAdmin || lead.assigneeId === currentUser?.id) && (
                                lead.relatedCaseId ? (
                                    <Link 
                                        to={`/case/${lead.relatedCaseId}`}
                                        className="flex items-center gap-1 ml-auto px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-bold transition-all border border-slate-600"
                                    >
                                        <FolderOpen size={16} /> 사건 보기
                                    </Link>
                                ) : (
                                    <button 
                                        onClick={() => handleStartConsult(lead)}
                                        className="flex items-center gap-1 ml-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-bold shadow-lg shadow-emerald-900/20 transition-all hover:-translate-y-0.5"
                                    >
                                        상담 시작 <ArrowRight size={16} />
                                    </button>
                                )
                            )}
                          </div>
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
                <div className="p-16 text-center text-slate-500"><Loader2 className="animate-spin mx-auto" /></div>
              ) : filteredLeads.length === 0 ? (
                 <div className="p-16 text-center text-slate-500">조회된 영업 DB가 없습니다.</div>
              ) : (
                <div className="flex flex-col">
                  {filteredLeads.map(lead => (
                    <div key={lead.id} className="p-4 border-b border-slate-800 hover:bg-slate-800/50 transition-colors">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-2">
                           <span className="font-bold text-lg text-white">{lead.clientName}</span>
                           {lead.history && lead.history.length > 0 && (
                            <History
                                size={16}
                                className="text-slate-500 cursor-pointer"
                                onClick={e => showHistory(e, lead)}
                            />
                           )}
                        </div>
                        {getStatusBadge(lead.status)}
                      </div>
                      
                      <div className="space-y-2 mb-4 text-sm text-slate-400">
                         <div className="flex justify-between">
                            <span>연락처</span>
                            <span className="text-slate-200">{lead.phone}</span>
                         </div>
                         <div className="flex justify-between">
                            <span>유입 경로</span>
                            <span className={`text-xs px-2 py-0.5 rounded border ${lead.source === 'landing_page' ? 'bg-indigo-900/30 text-indigo-300 border-indigo-800' : 'bg-slate-800 text-slate-400 border-slate-700'}`}>
                                {lead.source === 'landing_page' ? '온라인광고' : lead.source === 'excel' ? '엑셀업로드' : '수기입력'}
                            </span>
                         </div>
                         <div className="flex justify-between">
                            <span>예상 부채</span>
                            <span className="text-slate-200 font-mono">{lead.estimatedDebt ? formatNumber(lead.estimatedDebt) : '-'}원</span>
                         </div>
                         <div className="flex justify-between items-center">
                            <span>담당자</span>
                            <span className="text-slate-200">
                                {lead.assigneeName ? (
                                    <div className="flex items-center gap-1.5">
                                      <div className="w-5 h-5 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-white">
                                        {lead.assigneeName[0]}
                                      </div>
                                      {lead.assigneeName}
                                    </div>
                                  ) : '-'}
                            </span>
                         </div>
                      </div>

                      <div className="flex gap-2 pt-2 border-t border-slate-800/50">
                            {isAdmin && lead.assigneeId === undefined && (
                                <button 
                                  onClick={() => handleSingleAssignClick(lead.id)}
                                  className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold shadow-sm transition-colors flex justify-center items-center gap-1"
                                >
                                  <UserPlus size={16} /> 배정
                                </button>
                            )}
                            {isAdmin && lead.assigneeId !== undefined && (
                                <button
                                  onClick={() => handleSingleAssignClick(lead.id)}
                                  className="flex-1 py-2 bg-yellow-900/50 hover:bg-yellow-900/70 text-yellow-300 rounded-lg text-sm font-bold border border-yellow-800/50 transition-colors flex justify-center items-center gap-1"
                                >
                                  <RefreshCw size={16} /> 재배정
                                </button>
                            )}
                            {(isAdmin || lead.assigneeId === currentUser?.id) && (
                                lead.relatedCaseId ? (
                                    <Link 
                                        to={`/case/${lead.relatedCaseId}`}
                                        className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-bold transition-all border border-slate-600 flex justify-center items-center gap-1"
                                    >
                                        <FolderOpen size={16} /> 사건 보기
                                    </Link>
                                ) : (
                                    <button 
                                        onClick={() => handleStartConsult(lead)}
                                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-bold shadow-lg shadow-emerald-900/20 transition-all hover:-translate-y-0.5 flex justify-center items-center gap-1"
                                    >
                                        상담 시작 <ArrowRight size={16} />
                                    </button>
                                )
                            )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
        </div>
      )}

      {activeTab === 'forms' && (
        <div className="bg-slate-900 rounded-xl border border-slate-800 shadow-lg overflow-hidden">
            <div className="p-4 border-b border-slate-800"><h3 className="font-bold text-lg text-white">랜딩페이지 캠페인</h3></div>
            {loading ? <p className="p-8 text-center text-slate-500"><Loader2 className="animate-spin mx-auto" /></p> :
            forms.length === 0 ? <p className="p-8 text-center text-slate-500">생성된 랜딩페이지가 없습니다.</p> :
            <div className="divide-y divide-slate-800">
                {forms.map(form => (
                    <div key={form.id} className="p-4 flex flex-col md:flex-row justify-between items-center gap-4">
                        <div>
                            <p className="font-bold text-white">{form.title}</p>
                            <p className="text-xs text-slate-500">{form.id}</p>
                        </div>
                        <div className="flex items-center gap-4 text-sm">
                            <div className="flex items-center gap-1 text-slate-400"><Eye size={14}/> {form.stats?.views || 0}</div>
                            <div className="flex items-center gap-1 text-emerald-400"><TrendingUp size={14}/> {form.stats?.conversions || 0}</div>
                            <div className="text-blue-400 font-bold">{form.stats?.views && form.stats.views > 0 ? ((form.stats.conversions/form.stats.views)*100).toFixed(1) : '0.0'}%</div>
                        </div>
                        <div className="flex items-center gap-2">
                           <button onClick={() => copyFormLink(form.id)} className="p-2 bg-slate-800 rounded"><Copy size={14}/></button>
                           <Link to={`/landing?formId=${form.id}`} target="_blank" className="p-2 bg-slate-800 rounded"><ExternalLink size={14}/></Link>
                           <button onClick={() => handleEditForm(form)} className="px-3 py-2 bg-blue-600 rounded text-xs font-bold flex items-center gap-1"><Edit2 size={12}/> 편집</button>
                        </div>
                    </div>
                ))}
            </div>}
        </div>
      )}
      
      {selectedLeadId && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 w-full max-w-sm rounded-2xl shadow-2xl border border-slate-700 overflow-hidden transform transition-all scale-100">
            <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-800">
              <h3 className="font-bold text-white text-lg">담당자 배정</h3>
              <button 
                onClick={() => setSelectedLeadId(null)}
                className="text-slate-400 hover:text-white p-1 rounded-full hover:bg-slate-700 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-4 max-h-[60vh] overflow-y-auto custom-scrollbar space-y-2">
              <p className="text-sm text-slate-400 mb-4 px-2">
                해당 DB를 담당할 상담원을 선택하세요.
              </p>
              {users.length > 0 ? users.map(user => (
                <button
                  key={user.id}
                  onClick={() => handleAssign(user.id)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-800 transition-colors border border-transparent hover:border-slate-700 group text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-slate-800 group-hover:bg-slate-700 flex items-center justify-center font-bold text-white border border-slate-700">
                    {user.name[0]}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-200 group-hover:text-white">{user.name}</p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                  </div>
                  <ArrowRight size={16} className="ml-auto text-slate-600 group-hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-all" />
                </button>
              )) : (
                <div className="text-center py-8 text-slate-500">
                  승인된 사용자가 없습니다.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* Manual Entry Modal */}
      {isManualAddOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-slate-900 w-full max-w-md rounded-2xl shadow-2xl border border-slate-700">
                <div className="p-5 border-b border-slate-800 flex justify-between items-center">
                    <h3 className="font-bold text-white text-lg flex items-center gap-2"><Keyboard size={20} className="text-blue-400" /> 수기 입력</h3>
                    <button onClick={() => setIsManualAddOpen(false)} className="text-slate-400 hover:text-white"><X size={20}/></button>
                </div>
                <form onSubmit={handleManualSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-400 mb-1">고객명 *</label>
                        <input type="text" required value={newLead.clientName} onChange={e => setNewLead({...newLead, clientName: e.target.value})} className="w-full p-2 bg-slate-950 border border-slate-700 rounded text-white focus:ring-1 focus:ring-blue-500" placeholder="홍길동" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-400 mb-1">연락처 *</label>
                        <input type="text" required value={newLead.phone} onChange={e => setNewLead({...newLead, phone: e.target.value})} className="w-full p-2 bg-slate-950 border border-slate-700 rounded text-white focus:ring-1 focus:ring-blue-500" placeholder="010-0000-0000" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-400 mb-1">예상 부채 (원)</label>
                        <input type="number" value={newLead.estimatedDebt} onChange={e => setNewLead({...newLead, estimatedDebt: Number(e.target.value)})} className="w-full p-2 bg-slate-950 border border-slate-700 rounded text-white focus:ring-1 focus:ring-blue-500" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-400 mb-1">지역</label>
                        <input type="text" value={newLead.region} onChange={e => setNewLead({...newLead, region: e.target.value})} className="w-full p-2 bg-slate-950 border border-slate-700 rounded text-white focus:ring-1 focus:ring-blue-500" placeholder="서울 강남구" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-400 mb-1">메모</label>
                        <textarea value={newLead.notes} onChange={e => setNewLead({...newLead, notes: e.target.value})} className="w-full p-2 bg-slate-950 border border-slate-700 rounded text-white focus:ring-1 focus:ring-blue-500 h-20" placeholder="상담 참고사항" />
                    </div>
                    <div className="flex justify-end pt-2">
                        <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold">등록하기</button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {historyTooltip && leads.find(l => l.id === historyTooltip.leadId) && (
        <div className="fixed z-50 p-3 bg-slate-950 border border-slate-700 rounded-lg shadow-2xl max-w-lg" style={{ top: historyTooltip.y + 10, left: historyTooltip.x + 10 }}>
            <h4 className="font-bold text-white text-sm mb-2 pb-2 border-b border-slate-800">변경 이력</h4>
            <ul className="space-y-1.5 text-xs">
                {leads.find(l => l.id === historyTooltip.leadId)!.history
                    .slice() 
                    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                    .map((event, i) => (
                        <li key={i} className="flex gap-2 items-start">
                            <span className="text-slate-600 font-mono w-28 shrink-0">{new Date(event.timestamp).toLocaleString()}</span>
                            <span className={`font-bold w-16 shrink-0 ${event.action === '배정' ? 'text-blue-400' : event.action === '재배정' ? 'text-yellow-400' : 'text-slate-400'}`}>{event.action}</span>
                            <span className="text-slate-300">{event.actorName}: {event.notes}</span>
                        </li>
                    ))}
            </ul>
        </div>
      )}
    </div>
  );
};
