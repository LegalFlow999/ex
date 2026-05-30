import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { fetchCaseData, generateFinalDocument } from '../services/api';
import { ComputeResponse, DebtCertificateStore, DebtCertificateRecord, DebtCertificateStatus, DebtCertificateSpecialNotes } from '../types';
import { ArrowLeft, Check, FileCheck, Edit, FileText, Download, Loader2, Circle, Upload, Trash2, Eye, File as FileIcon, Pen, Sparkles, X, Save, UserCheck, Building, Users, Paperclip, AlertCircle } from 'lucide-react';
import { formatKoreanCurrency } from '../utils';
import { saveFile, getFilesForCase, getFile, deleteFile, saveDocument, getDocumentsForCase, saveDebtCertificates, getDebtCertificates } from '../services/db';

const salariedDocs = [
  "신청인 본인의 예금계좌 사본", "주민등록등본 및 초본, 가족관계 증명서, 혼인관계 증명서",
  "지방세 세목별 과세증명서", "자동차 등록원부", "출입국 사실증명원", "소득금액증명원",
  "국민연금 산정용 가입내역확인서", "국민연금 가입자 가입증명", "건강보험 자격득실 확인서",
  "지적전산 자료조회결과", "보험가입내역 조회결과", "가상 보험해지환급금 증명서",
  "보험납입현황", "재직증명서 또는 근로계약서", "급여명세서", "근로소득원천징수영수증",
  "금융거래내역서", "계좌통합조회 은행별 계좌내역목록", "임대차계약서", "부동산 등기사항증명서"
];

const businessDocs = [
  "신청인 본인의 예금계좌 사본", "주민등록등본 및 초본, 가족관계 증명서, 혼인관계 증명서",
  "지방세 세목별 과세증명서", "자동차 등록원부", "출입국 사실증명원", "소득금액증명원",
  "사업자등록증", "부가가치세 표준증명원 및 재무제표증명원", "매출, 매입처별 세금계산서",
  "사실증명원(사업자유무, 납세증명, 체납, 무소득)", "국민연금 산정용 가입내역확인서",
  "국민연금 가입자 가입증명", "건강보험 자격득실 확인서", "지적전산 자료조회결과",
  "보험가입내역 조회결과", "가상 보험해지환급금 증명서", "보험납입현황", "금융거래내역서",
  "계좌통합조회 은행별 계좌내역목록", "임대차 계약서"
];

const finalDocs = [
    "개인회생 개시신청서", "채권자목록", "재산목록", "수입 및 지출에 관한 목록", "진술서", "변제계획안 및 변제예정액표", "소송위임장", "금지명령 신청서"
];

type IncomeType = 'salaried' | 'business' | 'both';

const CourtFilingPrepPage: React.FC = () => {
  const { id: caseId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [data, setData] = useState<ComputeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeStep, setActiveStep] = useState(1);
  const [incomeType, setIncomeType] = useState<IncomeType | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, { fileName: string, fileType: string }>>({});
  const [busyDocs, setBusyDocs] = useState<Set<string>>(new Set());
  
  const [debtCertificates, setDebtCertificates] = useState<DebtCertificateStore>({});

  const [finalDocContents, setFinalDocContents] = useState<Record<string, string>>({});
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<{ name: string; content: string } | null>(null);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  
  const [exporting, setExporting] = useState(false);


  useEffect(() => {
    if (!caseId) return;
    const loadAllData = async () => {
      setLoading(true);
      try {
        const [caseResponse, filesResponse, docsResponse, debtCertsResponse] = await Promise.all([
          fetchCaseData(caseId),
          getFilesForCase(caseId),
          getDocumentsForCase(caseId),
          getDebtCertificates(caseId)
        ]);
        setData(caseResponse);
        setUploadedFiles(filesResponse);
        setFinalDocContents(docsResponse);

        const initialCerts: DebtCertificateStore = debtCertsResponse || {};
        if (caseResponse.rawIntake?.debts) {
            for (const debt of caseResponse.rawIntake.debts) {
                if (!initialCerts[debt.creditor]) {
                    initialCerts[debt.creditor] = {
                        status: 'not_requested',
                        notes: '',
                        specialNotes: { isOverdue: false, isSold: false, noDebt: false, hasGuarantor: false }
                    };
                }
            }
        }
        setDebtCertificates(initialCerts);

      } catch (err) { console.error(err); } 
      finally { setLoading(false); }
    };
    loadAllData();
  }, [caseId]);

  useEffect(() => {
    if (!caseId || Object.keys(debtCertificates).length === 0) return;
    const handler = setTimeout(() => {
        saveDebtCertificates(caseId, debtCertificates);
    }, 1000); // Debounce save
    return () => clearTimeout(handler);
  }, [debtCertificates, caseId]);


  const requiredDocs = useMemo(() => {
    if (!incomeType) return [];
    const combined = [...new Set([...salariedDocs, ...businessDocs])];
    if (incomeType === 'salaried') return salariedDocs;
    if (incomeType === 'business') return businessDocs;
    if (incomeType === 'both') return combined.sort();
    return [];
  }, [incomeType]);

  const steps = [
    { num: 1, label: '유형 선택' },
    { num: 2, label: '서류 준비' },
    { num: 3, label: '부채증명서 발급' },
    { num: 4, label: '내용 검토' },
    { num: 5, label: '최종 생성' },
  ];
  
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, docName: string) => {
    const file = e.target.files?.[0];
    if (!file || !caseId) return;

    setBusyDocs(prev => new Set(prev).add(docName));
    try {
      await saveFile(caseId, docName, file);
      setUploadedFiles(prev => ({
        ...prev,
        [docName]: { fileName: file.name, fileType: file.type }
      }));
    } catch(err) {
      console.error("File upload failed", err);
      alert("파일 업로드에 실패했습니다.");
    } finally {
      setBusyDocs(prev => {
        const newSet = new Set(prev);
        newSet.delete(docName);
        return newSet;
      });
    }
  };
  
  const handleFileView = async (docName: string) => {
    if (!caseId) return;
    setBusyDocs(prev => new Set(prev).add(docName));
    try {
      const file = await getFile(caseId, docName);
      if (file) {
        const url = URL.createObjectURL(file);
        window.open(url, '_blank');
        URL.revokeObjectURL(url); // Clean up
      }
    } catch(err) {
      console.error("Failed to view file", err);
    } finally {
       setBusyDocs(prev => {
        const newSet = new Set(prev);
        newSet.delete(docName);
        return newSet;
      });
    }
  };

  const handleFileDelete = async (docName: string) => {
    if (!caseId || !window.confirm(`'${docName}' 파일을 삭제하시겠습니까?`)) return;
    setBusyDocs(prev => new Set(prev).add(docName));
    try {
      await deleteFile(caseId, docName);
      setUploadedFiles(prev => {
        const newFiles = {...prev};
        delete newFiles[docName];
        return newFiles;
      });
    } catch(err) {
      console.error("Failed to delete file", err);
    } finally {
      setBusyDocs(prev => {
        const newSet = new Set(prev);
        newSet.delete(docName);
        return newSet;
      });
    }
  };


  const handleExport = () => {
    setExporting(true);
    setTimeout(() => {
        setExporting(false);
        alert('법원 제출용 PDF 패키지가 생성되어 다운로드되었습니다. (시뮬레이션)');
    }, 2000);
  };
  
  const handleEditDoc = (docName: string) => {
    setEditingDoc({
        name: docName,
        content: finalDocContents[docName] || `## ${docName} ##\n\n[내용을 입력하세요]`
    });
    setIsEditorOpen(true);
  };

  const handleSaveDoc = async () => {
      if (!editingDoc || !caseId) return;
      try {
          await saveDocument(caseId, editingDoc.name, editingDoc.content);
          setFinalDocContents(prev => ({ ...prev, [editingDoc.name]: editingDoc.content }));
          setIsEditorOpen(false);
          setEditingDoc(null);
      } catch (err) {
          console.error("Failed to save document", err);
          alert("문서 저장에 실패했습니다.");
      }
  };

  const handleGenerateAiDraft = async () => {
      if (!editingDoc || !data) return;
      setIsAiGenerating(true);
      try {
          const draft = await generateFinalDocument(data, editingDoc.name);
          setEditingDoc(prev => prev ? { ...prev, content: draft } : null);
      } catch (err) {
          console.error(err);
          alert("AI 초안 생성에 실패했습니다.");
      } finally {
          setIsAiGenerating(false);
      }
  };

  const handleDebtCertChange = (creditor: string, field: keyof DebtCertificateRecord, value: any) => {
    setDebtCertificates(prev => ({
      ...prev,
      [creditor]: { ...prev[creditor], [field]: value }
    }));
  };
  
  const handleSpecialNoteChange = (creditor: string, field: keyof DebtCertificateSpecialNotes, value: boolean) => {
    setDebtCertificates(prev => ({
      ...prev,
      [creditor]: {
        ...prev[creditor],
        specialNotes: { ...prev[creditor].specialNotes, [field]: value }
      }
    }));
  };

  const debtCertStatusColors: Record<DebtCertificateStatus, string> = {
    not_requested: 'bg-slate-700 text-slate-300 border-slate-600',
    requested: 'bg-blue-900 text-blue-100 border-blue-700',
    completed: 'bg-emerald-900 text-emerald-100 border-emerald-700',
    problem: 'bg-red-900 text-red-100 border-red-700',
  };

  if (loading) {
    return <div className="flex justify-center items-center h-96"><Loader2 className="animate-spin text-blue-500" /></div>;
  }
  if (!data || !data.rawIntake) {
    return <div className="text-center p-8">데이터를 불러올 수 없습니다.</div>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-800 rounded-full"><ArrowLeft /></button>
        <div>
          <h1 className="text-3xl font-bold text-white">법원 제출 서류 준비</h1>
          <p className="text-slate-400 mt-1">{data.client.name} ({data.caseId})</p>
        </div>
      </div>

      {/* Stepper */}
      <div className="flex justify-between items-center bg-slate-900 p-4 rounded-xl border border-slate-800">
        {steps.map(step => (
          <React.Fragment key={step.num}>
            <div className={`flex items-center gap-3 transition-opacity ${activeStep >= step.num ? 'opacity-100' : 'opacity-40'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${activeStep >= step.num ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-400'}`}>
                {step.num}
              </div>
              <p className={`font-bold ${activeStep >= step.num ? 'text-white' : 'text-slate-400'}`}>{step.label}</p>
            </div>
            {step.num < steps.length && <div className="flex-1 h-0.5 bg-slate-700 mx-4" />}
          </React.Fragment>
        ))}
      </div>

      {/* Content */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 p-8 min-h-[50vh]">
        {activeStep === 1 && (
            <div>
                <h3 className="text-xl font-bold mb-2">1단계: 소득 유형 선택</h3>
                <p className="text-slate-400 mb-6">신청인의 소득 유형에 따라 준비할 서류 목록이 달라집니다.</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {(['salaried', 'business', 'both'] as IncomeType[]).map(type => (
                        <button key={type} onClick={() => { setIncomeType(type); setActiveStep(2); }}
                            className={`p-8 rounded-xl border-2 text-left transition-all hover:scale-105 hover:bg-slate-800 ${incomeType === type ? 'border-blue-500 bg-slate-800' : 'border-slate-700'}`}>
                            <div className="flex items-center gap-3 text-white mb-3">
                                {type==='salaried' && <UserCheck size={24}/>}
                                {type==='business' && <Building size={24}/>}
                                {type==='both' && <Users size={24}/>}
                                <span className="text-lg font-bold">
                                    {type==='salaried' ? '근로소득자' : type==='business' ? '사업소득자' : '복합소득자'}
                                </span>
                            </div>
                            <p className="text-sm text-slate-400">
                                {type==='salaried' ? '4대 보험에 가입된 직장인입니다.' : type==='business' ? '개인사업자 또는 프리랜서입니다.' : '근로소득과 사업소득이 모두 있습니다.'}
                            </p>
                        </button>
                    ))}
                </div>
            </div>
        )}
        {activeStep === 2 && (
            <div>
                <h3 className="text-xl font-bold mb-2">2단계: 필수 서류 준비</h3>
                <p className="text-slate-400 mb-6">각 항목에 맞는 서류(PDF, 이미지)를 업로드하세요. 파일은 브라우저 내에 안전하게 저장됩니다.</p>
                <div className="mb-6">
                    <div className="h-2 w-full bg-slate-800 rounded-full">
                        <div className="h-2 bg-blue-600 rounded-full transition-all duration-500" style={{width: `${(Object.keys(uploadedFiles).length / requiredDocs.length) * 100}%`}}></div>
                    </div>
                    <p className="text-right text-sm text-slate-400 mt-2">{Object.keys(uploadedFiles).length} / {requiredDocs.length} 완료</p>
                </div>
                <div className="space-y-3">
                    {requiredDocs.map(doc => {
                      const isUploaded = !!uploadedFiles[doc];
                      const isBusy = busyDocs.has(doc);
                      return (
                        <div key={doc} className={`p-4 rounded-lg border flex items-center justify-between transition-all ${isUploaded ? 'bg-emerald-950/30 border-emerald-800/50' : 'bg-slate-950 border-slate-800'}`}>
                          <div className="flex items-center gap-3">
                             {isBusy ? <Loader2 size={18} className="animate-spin text-blue-400"/> : isUploaded ? <FileIcon size={18} className="text-emerald-400"/> : <Circle size={18} className="text-slate-600"/>}
                             <div>
                               <p className={`font-medium ${isUploaded ? 'text-white' : 'text-slate-300'}`}>{doc}</p>
                               {isUploaded && <p className="text-xs text-slate-500 truncate max-w-xs">{uploadedFiles[doc].fileName}</p>}
                             </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {isUploaded ? (<><button onClick={() => handleFileView(doc)} disabled={isBusy} className="text-xs flex items-center gap-1 bg-slate-700 hover:bg-slate-600 text-white px-2 py-1 rounded"><Eye size={14}/> 보기</button><button onClick={() => handleFileDelete(doc)} disabled={isBusy} className="text-xs flex items-center gap-1 bg-red-900/30 hover:bg-red-900/50 text-red-300 px-2 py-1 rounded"><Trash2 size={14}/> 삭제</button></>) 
                            : (<label className="cursor-pointer text-xs flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded font-bold"><Upload size={14}/> 파일 업로드<input type="file" className="hidden" accept=".pdf,image/*" onChange={(e) => handleFileUpload(e, doc)} disabled={isBusy} /></label>)}
                          </div>
                        </div>
                      )
                    })}
                </div>
            </div>
        )}
        {activeStep === 3 && (
            <div>
                <h3 className="text-xl font-bold mb-2">3단계: 부채증명서 발급 관리</h3>
                <p className="text-slate-400 mb-6">각 채권자별 부채증명서 발급 현황을 관리하고 특이사항을 기록합니다.</p>
                <div className="grid grid-cols-1 gap-4">
                    {data.rawIntake.debts.map(debt => {
                        const cert = debtCertificates[debt.creditor];
                        if (!cert) return null;
                        
                        const docKey = `부채증명서_${debt.creditor}`;
                        const fileInfo = uploadedFiles[docKey];
                        const isCertBusy = busyDocs.has(docKey);

                        return (
                          <div key={debt.creditor} className={`p-5 rounded-xl border transition-all ${cert.status === 'completed' ? 'bg-emerald-900/10 border-emerald-800' : 'bg-slate-950 border-slate-800'}`}>
                            {/* Card Header */}
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                                <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                                        cert.status === 'completed' ? 'bg-emerald-600 text-white' : 
                                        cert.status === 'problem' ? 'bg-red-600 text-white' :
                                        cert.status === 'requested' ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300'
                                    }`}>
                                        {cert.status === 'completed' ? <Check size={16}/> : cert.status === 'problem' ? '!' : cert.status === 'requested' ? '...' : '-'}
                                    </div>
                                    <div>
                                        <p className="font-bold text-white text-lg">{debt.creditor}</p>
                                        <p className="text-xs text-slate-400">원금: {formatKoreanCurrency(debt.principal)}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <select value={cert.status} onChange={e => handleDebtCertChange(debt.creditor, 'status', e.target.value)}
                                        className={`text-xs font-bold rounded px-3 py-1.5 border outline-none cursor-pointer ${debtCertStatusColors[cert.status]}`}>
                                        <option value="not_requested">발급 전</option>
                                        <option value="requested">발급 신청중</option>
                                        <option value="completed">발급 완료</option>
                                        <option value="problem">특이사항/문제</option>
                                    </select>
                                </div>
                            </div>
                            
                            {/* Note Input */}
                            <div className="mb-4">
                                <input type="text" placeholder="진행 상황 메모 (예: 팩스 발송 완료, 담당자 통화 예정)" value={cert.notes} onChange={e => handleDebtCertChange(debt.creditor, 'notes', e.target.value)}
                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:ring-1 focus:ring-blue-500 outline-none placeholder-slate-600"/>
                            </div>

                            {/* Certificate File Upload Section */}
                            <div className={`p-3 rounded-lg border border-dashed flex items-center justify-between transition-colors ${fileInfo ? 'bg-emerald-950/20 border-emerald-800/50 border-solid' : 'bg-slate-900/50 border-slate-700'}`}>
                                <div className="flex items-center gap-3">
                                    {isCertBusy ? (
                                        <Loader2 size={18} className="animate-spin text-blue-400"/>
                                    ) : fileInfo ? (
                                        <FileCheck size={18} className="text-emerald-400"/> 
                                    ) : (
                                        <AlertCircle size={18} className="text-slate-500"/>
                                    )}
                                    
                                    <div className="flex flex-col">
                                        <span className={`text-sm font-medium ${fileInfo ? "text-emerald-300" : "text-slate-400"}`}>
                                            {fileInfo ? '부채증명서 파일 등록됨' : '증명서 파일 미등록'}
                                        </span>
                                        {fileInfo && <span className="text-xs text-slate-500 max-w-xs truncate">{fileInfo.fileName}</span>}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {fileInfo ? (
                                        <>
                                            <button onClick={() => handleFileView(docKey)} disabled={isCertBusy} className="text-xs bg-slate-800 hover:bg-slate-700 text-white px-3 py-1.5 rounded-lg border border-slate-600 flex items-center gap-1">
                                                <Eye size={14}/> 보기
                                            </button>
                                            <button onClick={() => handleFileDelete(docKey)} disabled={isCertBusy} className="text-xs bg-red-950/50 hover:bg-red-900/50 text-red-300 px-3 py-1.5 rounded-lg border border-red-900/50 flex items-center gap-1">
                                                <Trash2 size={14}/> 삭제
                                            </button>
                                        </>
                                    ) : (
                                        <label className={`cursor-pointer text-xs flex items-center gap-1 px-3 py-1.5 rounded-lg font-bold transition-colors ${isCertBusy ? 'bg-slate-700 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}>
                                            <Upload size={14}/> {isCertBusy ? '업로드 중...' : '파일 업로드'}
                                            <input type="file" className="hidden" accept=".pdf,image/*" onChange={(e) => handleFileUpload(e, docKey)} disabled={isCertBusy} />
                                        </label>
                                    )}
                                </div>
                            </div>

                            {/* Checkboxes */}
                            <div className="mt-4 pt-3 border-t border-slate-800 flex flex-wrap gap-x-6 gap-y-2">
                                {(Object.keys(cert.specialNotes) as (keyof DebtCertificateSpecialNotes)[]).map(key => (
                                    <label key={key} className="flex items-center gap-2 cursor-pointer group">
                                        <input type="checkbox" checked={cert.specialNotes[key]} onChange={e => handleSpecialNoteChange(debt.creditor, key, e.target.checked)}
                                            className="w-4 h-4 rounded bg-slate-800 border-slate-600 text-blue-600 focus:ring-blue-500 transition-colors" />
                                        <span className={`text-xs ${cert.specialNotes[key] ? 'text-blue-300 font-bold' : 'text-slate-500 group-hover:text-slate-400'}`}>
                                            {key==='isOverdue' ? '이자 3회 이상 미납' : key==='isSold' ? '채권 매각(양도)됨' : key==='noDebt' ? '채무 없음(0원)' : '보증인 있음'}
                                        </span>
                                    </label>
                                ))}
                            </div>
                          </div>  
                        )
                    })}
                </div>
            </div>
        )}
        {activeStep === 4 && (
            <div className="space-y-6">
                 <h3 className="text-xl font-bold mb-2">4단계: 신청서 내용 최종 검토</h3>
                 <p className="text-slate-400 mb-6">자동 생성될 문서의 핵심 내용을 검토합니다. 수정이 필요하면 '수정하기'를 누르세요.</p>
                 <div className="space-y-4">
                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                        <div className="flex justify-between items-center"><h4 className="font-bold text-white">기본 사항</h4><Link to={`/intake`} state={{ editMode: true, initialData: data.rawIntake, caseId }} className="text-xs text-blue-400 flex items-center gap-1"><Edit size={12}/> 수정하기</Link></div>
                        <p className="text-sm text-slate-400 mt-2">신청인: {data.client.name}, 주소: {data.client.residence}, 관할법원: {data.client.court}</p>
                    </div>
                     <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                        <div className="flex justify-between items-center"><h4 className="font-bold text-white">재산 및 채무</h4><Link to={`/intake`} state={{ editMode: true, initialData: data.rawIntake, caseId }} className="text-xs text-blue-400 flex items-center gap-1"><Edit size={12}/> 수정하기</Link></div>
                        <p className="text-sm text-slate-400 mt-2">총 채무액: {formatKoreanCurrency(data.base.debtTotal)}, 청산가치: {formatKoreanCurrency(data.base.liq)}</p>
                    </div>
                     <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                        <div className="flex justify-between items-center"><h4 className="font-bold text-white">소득 및 변제계획</h4><Link to={`/intake`} state={{ editMode: true, initialData: data.rawIntake, caseId }} className="text-xs text-blue-400 flex items-center gap-1"><Edit size={12}/> 수정하기</Link></div>
                        <p className="text-sm text-slate-400 mt-2">월 소득: {formatKoreanCurrency(data.client.monthlyIncome)}, 월 변제금: {formatKoreanCurrency(data.preferred?.monthly || 0)} ({data.preferred?.m}개월)</p>
                    </div>
                 </div>
            </div>
        )}
        {activeStep === 5 && (
            <div>
                <h3 className="text-xl font-bold mb-2">5단계: 최종 문서 생성</h3>
                <p className="text-slate-400 mb-6">아래 문서들을 작성/검토한 후, 전체 PDF로 내보내세요.</p>
                <div className="space-y-3 mb-8">
                    {finalDocs.map(doc => {
                        const isCompleted = !!finalDocContents[doc];
                        return (
                            <div key={doc} className={`p-4 rounded-lg border flex items-center justify-between transition-colors ${isCompleted ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-950 border-slate-800'}`}>
                                <div className="flex items-center gap-3">
                                    {isCompleted ? <FileCheck size={18} className="text-emerald-400"/> : <FileText size={18} className="text-slate-500"/>}
                                    <span className={`font-medium ${isCompleted ? 'text-white' : 'text-slate-400'}`}>{doc}</span>
                                </div>
                                <button onClick={() => handleEditDoc(doc)} className="text-xs flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded font-bold">
                                    <Pen size={14}/> {isCompleted ? '수정하기' : '작성하기'}
                                </button>
                            </div>
                        );
                    })}
                </div>
                <div className="text-center">
                    <button onClick={handleExport} disabled={exporting} className="px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg flex items-center gap-3 mx-auto transition-all disabled:opacity-50">
                        {exporting ? <Loader2 className="animate-spin" /> : <Download />}
                        {exporting ? '생성 중...' : '전체 서류 PDF로 내보내기'}
                    </button>
                </div>
            </div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="flex justify-between">
        <button onClick={() => setActiveStep(s => Math.max(1, s-1))} disabled={activeStep === 1} className="px-6 py-2 bg-slate-800 text-white rounded-lg disabled:opacity-50">이전</button>
        <button onClick={() => setActiveStep(s => Math.min(5, s+1))} disabled={activeStep === 5 || (activeStep === 1 && !incomeType)} className="px-6 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50">다음</button>
      </div>
      
      {isEditorOpen && editingDoc && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-slate-900 w-full max-w-3xl h-[90vh] rounded-2xl shadow-2xl border border-slate-700 flex flex-col">
            <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-800 rounded-t-2xl">
              <h3 className="font-bold text-lg text-white flex items-center gap-2"><Pen size={20} className="text-blue-400" />{editingDoc.name} 작성/수정</h3>
              <button onClick={() => setIsEditorOpen(false)} className="p-2 hover:bg-slate-700 rounded-full text-slate-400 hover:text-white"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-2"><textarea className="w-full h-full bg-slate-950 p-4 rounded-lg border border-slate-700 text-slate-200 text-sm leading-relaxed resize-none custom-scrollbar" value={editingDoc.content} onChange={e => setEditingDoc(prev => prev ? { ...prev, content: e.target.value } : null)} /></div>
            <div className="p-4 border-t border-slate-700 bg-slate-800 rounded-b-2xl flex justify-between items-center">
              <button onClick={handleGenerateAiDraft} disabled={isAiGenerating} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 shadow-lg disabled:opacity-50 transition-colors">{isAiGenerating ? <Loader2 className="animate-spin" /> : <Sparkles />}AI 초안 생성</button>
              <div className="flex gap-3">
                  <button onClick={() => setIsEditorOpen(false)} className="px-4 py-2 text-slate-400 font-medium hover:text-white hover:bg-slate-700 rounded-lg transition-colors">취소</button>
                  <button onClick={handleSaveDoc} className="px-6 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-lg"><Save size={16} className="inline-block mr-2" /> 저장</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CourtFilingPrepPage;
