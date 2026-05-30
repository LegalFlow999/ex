import React, { useEffect, useState } from 'react';
import { CallLog } from '../types';
import { fetchCallLogs, requestSummary } from '../services/api';
import { Play, FileText, Loader2, Sparkles, AlertCircle } from 'lucide-react';

interface CallLogSectionProps {
  caseId: string;
}

const CallLogSection: React.FC<CallLogSectionProps> = ({ caseId }) => {
  const [logs, setLogs] = useState<CallLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState<string | null>(null);

  useEffect(() => {
    const loadLogs = async () => {
      setLoading(true);
      try {
        const data = await fetchCallLogs(caseId);
        setLogs(data);
      } catch (e) {
        console.error("Failed to load call logs", e);
      } finally {
        setLoading(false);
      }
    };
    if (caseId) loadLogs();
  }, [caseId]);

  const handleSummarize = async (log: CallLog) => {
    setSummaryLoading(log.CallID);
    try {
      const res = await requestSummary(log.CallID);
      // Update local state
      setLogs(prev => prev.map(l => l.CallID === log.CallID ? { ...l, Summary: res.summary, Status: 'DONE' } : l));
    } catch (e) {
      alert("요약 요청 실패");
    } finally {
      setSummaryLoading(null);
    }
  };

  if (loading) return <div className="p-4 text-center text-slate-500">로딩 중...</div>;

  return (
    <div className="bg-slate-900 rounded-xl shadow-sm border border-slate-800 overflow-hidden">
      <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-800/50">
        <h3 className="font-bold text-slate-200 flex items-center gap-2">
          <FileText className="w-5 h-5 text-blue-500" />
          통화 기록 및 AI 요약
        </h3>
        <span className="text-xs bg-blue-900/50 text-blue-300 px-2 py-1 rounded-full border border-blue-800">Gemini Powered</span>
      </div>
      
      {logs.length === 0 ? (
        <div className="p-8 text-center text-slate-500">
          <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p>등록된 통화 기록이 없습니다.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-800">
          {logs.map((log) => (
            <div key={log.CallID} className="p-5 hover:bg-slate-800/50 transition-colors">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                {/* File Info */}
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg ${log.Type === 'audio' ? 'bg-purple-900/30 text-purple-400' : 'bg-emerald-900/30 text-emerald-400'}`}>
                    {log.Type === 'audio' ? <Play size={20} /> : <FileText size={20} />}
                  </div>
                  <div>
                    <p className="font-medium text-slate-200 text-sm">{log.FileName}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date(log.UploadTime).toLocaleString('ko-KR')} | {log.PhoneNumber}
                    </p>
                    
                    {log.Type === 'audio' && log.AudioLink && (
                       <a href={log.AudioLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 mt-2 text-xs text-blue-400 hover:underline">
                         <Play size={12} /> 재생하기
                       </a>
                    )}
                  </div>
                </div>

                {/* Summary Section */}
                <div className="flex-1 md:max-w-xl bg-slate-950 rounded-lg p-3 border border-slate-800">
                  {log.Status === 'DONE' && log.Summary ? (
                    <div className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
                      <div className="flex items-center gap-1 mb-2 text-indigo-400 font-semibold text-xs">
                        <Sparkles size={12} /> AI 요약
                      </div>
                      {log.Summary}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500">요약이 없습니다.</span>
                      {log.Type === 'text' && (
                        <button 
                          onClick={() => handleSummarize(log)}
                          disabled={summaryLoading === log.CallID}
                          className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 text-white text-xs rounded hover:bg-indigo-700 transition-colors disabled:opacity-50"
                        >
                          {summaryLoading === log.CallID ? <Loader2 className="animate-spin" size={12} /> : <Sparkles size={12} />}
                          요약하기
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CallLogSection;
