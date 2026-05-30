
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { fetchCaseData } from '../services/api';
import { ComputeResponse } from '../types';
import { FileText, Upload, CheckCircle, Clock, Trash2, ArrowLeft, Loader2, Circle, Eye, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { saveFile, getFilesForCase, deleteFile, getFile } from '../services/db';

const requiredDocs = [
  "주민등록등본 및 초본", "가족관계 증명서", "혼인관계 증명서", "지방세 세목별 과세증명서", 
  "자동차 등록원부", "출입국 사실증명원", "소득금액증명원", "건강보험 자격득실 확인서",
  "임대차계약서 사본", "급여명세서 (최근 3개월)"
];

const ClientDocuments: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [caseData, setCaseData] = useState<ComputeResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [uploadedFiles, setUploadedFiles] = useState<Record<string, any>>({});
    const [busyDocs, setBusyDocs] = useState<Set<string>>(new Set());

    useEffect(() => {
        if (user && (user as any).caseId) {
            loadAllData((user as any).caseId);
        }
    }, [user]);

    const loadAllData = async (caseId: string) => {
        setLoading(true);
        try {
            const [data, files] = await Promise.all([
                fetchCaseData(caseId),
                getFilesForCase(caseId)
            ]);
            setCaseData(data);
            setUploadedFiles(files);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, docName: string) => {
        const file = e.target.files?.[0];
        if (!file || !caseData) return;

        setBusyDocs(prev => new Set(prev).add(docName));
        try {
            await saveFile(caseData.caseId, docName, file);
            setUploadedFiles(prev => ({ ...prev, [docName]: { fileName: file.name, fileType: file.type } }));
        } catch (err) { alert("파일 업로드 실패"); }
        finally { setBusyDocs(prev => { const n = new Set(prev); n.delete(docName); return n; }); }
    };

    const handleFileDelete = async (docName: string) => {
        if (!caseData || !window.confirm(`'${docName}' 서류를 삭제하시겠습니까?`)) return;
        setBusyDocs(prev => new Set(prev).add(docName));
        try {
            await deleteFile(caseData.caseId, docName);
            setUploadedFiles(prev => { const n = { ...prev }; delete n[docName]; return n; });
        } catch (e) { console.error(e); }
        finally { setBusyDocs(prev => { const n = new Set(prev); n.delete(docName); return n; }); }
    };

    if (loading) return <div className="text-center p-12 text-slate-500"><Loader2 className="animate-spin mx-auto"/></div>;

    const uploadedCount = Object.keys(uploadedFiles).filter(k => requiredDocs.includes(k)).length;
    const totalCount = requiredDocs.length;
    const progress = (uploadedCount / totalCount) * 100;

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-20">
            <div className="flex items-center gap-4">
                <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 transition-colors"><ArrowLeft/></button>
                <h1 className="text-3xl font-black text-white">서류 제출 센터</h1>
            </div>

            <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 shadow-xl">
                <div className="flex justify-between items-end mb-4">
                    <div>
                        <h3 className="font-bold text-white text-lg">필수 제출 서류</h3>
                        <p className="text-sm text-slate-500 mt-1">법원 접수를 위해 아래 서류들을 모두 준비해 주세요.</p>
                    </div>
                    <p className="text-2xl font-black text-blue-500">{uploadedCount} / {totalCount}</p>
                </div>
                <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-600 transition-all duration-500" style={{ width: `${progress}%` }}></div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
                {requiredDocs.map(doc => {
                    const isUploaded = !!uploadedFiles[doc];
                    const isBusy = busyDocs.has(doc);
                    return (
                        <div key={doc} className={`p-5 rounded-2xl border transition-all ${isUploaded ? 'bg-slate-800/50 border-emerald-900/50' : 'bg-slate-900 border-slate-800'}`}>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="flex items-center gap-4">
                                    <div className={`p-3 rounded-xl ${isUploaded ? 'bg-emerald-900/20 text-emerald-400' : 'bg-slate-800 text-slate-600'}`}>
                                        <FileText size={24}/>
                                    </div>
                                    <div>
                                        <h4 className={`font-bold ${isUploaded ? 'text-white' : 'text-slate-400'}`}>{doc}</h4>
                                        {isUploaded ? (
                                            <p className="text-xs text-emerald-500 font-medium">제출 완료: {uploadedFiles[doc].fileName}</p>
                                        ) : (
                                            <p className="text-xs text-slate-600">미제출</p>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {isUploaded ? (
                                        <button onClick={() => handleFileDelete(doc)} disabled={isBusy} className="p-2 bg-red-900/20 text-red-400 rounded-lg border border-red-900/30 hover:bg-red-900/40 transition-colors">
                                            {isBusy ? <Loader2 size={16} className="animate-spin"/> : <Trash2 size={16}/>}
                                        </button>
                                    ) : (
                                        <label className="cursor-pointer px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-blue-900/20 transition-all active:scale-95">
                                            {isBusy ? <Loader2 size={16} className="animate-spin"/> : <Upload size={16}/>}
                                            파일 선택
                                            <input type="file" className="hidden" accept=".pdf,image/*" onChange={e => handleFileUpload(e, doc)} disabled={isBusy} />
                                        </label>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default ClientDocuments;
