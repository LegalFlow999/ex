
import React, { useState, useEffect } from 'react';
import { fetchAllCallLogs, requestSummary, fetchUsers } from '../services/api';
import { CallLog, User } from '../types';
import { Phone, FileText, Play, Search, Loader2, Sparkles, ChevronRight, Filter } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const CallLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<CallLog[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [summaryLoading, setSummaryLoading] = useState<string | null>(null);

  const { user, isAdmin } = useAuth();
  const [selectedUserId, setSelectedUserId] = useState<string>(''); // '' means All

  useEffect(() => {
    if (user) {
      loadInitialData();
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadLogs();
    }
  }, [selectedUserId, user]);

  const loadInitialData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      if (isAdmin) {
        const usersData = await fetchUsers();
        setUsers(usersData.filter(u => u.status === 'approved'));
      }
      await loadLogs();
    } catch (e) {
      console.error("Failed to load initial data", e);
    } finally {
      setLoading(false);
    }
  };

  const loadLogs = async () => {
    if (!user) return;
    setLoading(true);
    try {
      let data;
      if (isAdmin) {
        data = await fetchAllCallLogs(selectedUserId || undefined);
      } else {
        data = await fetchAllCallLogs(user.id);
      }
      setLogs(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(log =>
    log.PhoneNumber.includes(searchQuery) ||
    log.FileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (log.ownerName && log.ownerName.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (log.CaseID && log.CaseID.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleSummarize = async (log: CallLog) => {
    setSummaryLoading(log.CallID);
    try {
      const res = await requestSummary(log.CallID);
      setLogs(prev => prev.map(l => l.CallID === log.CallID ? { ...l, Summary: res.summary, Status: 'DONE' } : l));
    } catch (e) {
      alert("요약 요청 실패");
    } finally {
      setSummaryLoading(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-white">통화 기록 (Call Logs)</h1>
          <p className="text-slate-400 mt-1">
            {isAdmin ? '전체 사용자의 통화 내역을 조회합니다.' : '나의 상담 통화 내역 및 AI 요약을 관리합니다.'}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 text-slate-500" size={20} />
          <input
            type="text"
            placeholder="전화번호, 케이스ID, 담당자명 검색..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 text-white placeholder-slate-600"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {isAdmin && (
          <div className="relative">
            <Filter className="absolute left-3 top-3 text-slate-500" size={18} />
            <select
              className="w-full md:w-48 pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 text-white"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
            >
              <option value="">모든 사용자</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* List */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 shadow-lg overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">
             <Loader2 className="animate-spin mx-auto" />
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
             <Phone className="w-12 h-12 mx-auto mb-3 text-slate-700" />
             <p>검색 결과가 없습니다.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {filteredLogs.map(log => (
              <div key={log.CallID} className="p-6 hover:bg-slate-800/30 transition-colors">
                <div className="flex flex-col md:flex-row gap-6">
                   {/* Meta Info */}
                   <div className="md:w-64 shrink-0 space-y-2">
                      <div className="flex items-center gap-3">
                         <div className={`p-2.5 rounded-lg shrink-0 ${log.Type === 'audio' ? 'bg-purple-900/30 text-purple-400' : 'bg-emerald-900/30 text-emerald-400'}`}>
                           {log.Type === 'audio' ? <Play size={20} /> : <FileText size={20} />}
                         </div>
                         <div className="overflow-hidden">
                           <p className="font-bold text-slate-200 truncate">{log.PhoneNumber}</p>
                           {isAdmin && <p className="text-xs text-slate-400 font-bold">{log.ownerName}</p>}
                           <p className="text-xs text-slate-500">{new Date(log.UploadTime).toLocaleString()}</p>
                         </div>
                      </div>
                      <div className="pl-[52px]">
                         {log.CaseID ? (
                           <Link to={`/case/${log.CaseID}`} className="inline-flex items-center text-xs font-medium text-blue-400 hover:underline">
                             {log.CaseID} <ChevronRight size={12} />
                           </Link>
                         ) : (
                           <span className="text-xs text-slate-500">케이스 미연동</span>
                         )}
                         <p className="text-xs text-slate-600 mt-1 truncate" title={log.FileName}>{log.FileName}</p>
                      </div>
                   </div>

                   {/* Content/Summary */}
                   <div className="flex-1 min-w-0">
                      <div className="bg-slate-950/50 rounded-lg p-4 border border-slate-800 h-full">
                         {log.Summary ? (
                           <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                             <div className="flex items-center gap-1.5 text-indigo-400 font-bold text-xs mb-2">
                               <Sparkles size={14} /> AI 요약 완료
                             </div>
                             {log.Summary}
                           </div>
                         ) : (
                           <div className="flex flex-col items-center justify-center h-full py-2 gap-3 text-slate-500">
                              <span className="text-sm">요약된 내용이 없습니다.</span>
                              <button 
                                onClick={() => handleSummarize(log)}
                                disabled={summaryLoading === log.CallID}
                                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
                              >
                                {summaryLoading === log.CallID ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
                                Gemini 요약 실행
                              </button>
                           </div>
                         )}
                      </div>
                   </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CallLogsPage;
