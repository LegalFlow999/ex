import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, Users, FileBarChart, History, ArrowRight, Activity, PlusCircle, CheckCircle, RefreshCw, Bell, User, ChevronRight, Filter, ArrowUpDown, Calendar, DollarSign, Phone, Clock, Gavel } from 'lucide-react';
import { registerCaseAutomation, fetchNotifications, markNotificationRead, fetchMyClients, fetchCalendarEvents, fetchSettings, fetchUsers } from '../services/api';
import { Notification, DashboardClient, CalendarEvent, AppSettings, User as UserType } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { formatKoreanCurrency } from '../utils';

const Dashboard: React.FC = () => {
  const [caseId, setCaseId] = useState('');
  const [autoCaseNum, setAutoCaseNum] = useState('');
  const [autoClient, setAutoClient] = useState('');
  const [registering, setRegistering] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  
  // My Clients State
  const [myClients, setMyClients] = useState<DashboardClient[]>([]);
  const [clientsLoading, setClientsLoading] = useState(true);
  const [clientFilterStatus, setClientFilterStatus] = useState<string>('all');
  const [clientSearch, setClientSearch] = useState('');
  const [clientSort, setClientSort] = useState<{ key: 'date' | 'name' | 'debt'; direction: 'asc' | 'desc' }>({ key: 'date', direction: 'desc' });

  // Admin State
  const [users, setUsers] = useState<UserType[]>([]);
  const [selectedOwnerId, setSelectedOwnerId] = useState<string>('all');

  // Today's Schedule State
  const [todayEvents, setTodayEvents] = useState<CalendarEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);

  useEffect(() => {
    loadInitialData();
  }, [user]);

  const loadInitialData = async () => {
    if (!user) return;
    loadNotifications();
    loadSettings();
    loadMyClients();
    loadTodayEvents();
    if (isAdmin) {
      const usersData = await fetchUsers();
      setUsers(usersData.filter(u => u.status === 'approved' && u.role !== 'correction_officer'));
    }
  };

  const loadNotifications = async () => {
    try {
      const data = await fetchNotifications();
      setNotifications(data);
    } catch (e) {
      console.error(e);
    }
  };

  const loadSettings = async () => {
      try {
          const data = await fetchSettings();
          setSettings(data);
      } catch (e) { console.error(e); }
  };

  const loadMyClients = async () => {
    if (!user) return;
    setClientsLoading(true);
    try {
        const data = await fetchMyClients(isAdmin ? undefined : user.id);
        setMyClients(data);
    } catch (e) {
        console.error("Failed to load my clients", e);
    } finally {
        setClientsLoading(false);
    }
  };

  const loadTodayEvents = async () => {
      if (!user) return;
      setEventsLoading(true);
      try {
          const events = await fetchCalendarEvents(user.id);
          const today = new Date().toISOString().split('T')[0];
          setTodayEvents(events.filter(e => e.date === today));
      } catch (e) {
          console.error("Failed to load events", e);
      } finally {
          setEventsLoading(false);
      }
  };

  const handleRegisterAutomation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!autoCaseNum || !autoClient) return;
    
    setRegistering(true);
    try {
      await registerCaseAutomation(autoCaseNum, autoClient);
      alert("사건이 등록되었습니다. 매일 자동으로 업데이트됩니다.");
      setAutoCaseNum('');
      setAutoClient('');
    } catch (e) {
      alert("등록 실패");
    } finally {
      setRegistering(false);
    }
  };

  const handleNotificationClick = async (noti: Notification) => {
    if (!noti.read) {
      await markNotificationRead(noti.id);
      setNotifications(prev => prev.map(n => n.id === noti.id ? { ...n, read: true } : n));
    }
    if (noti.link) {
        navigate(noti.link);
    } else if (noti.message.includes('영업 DB')) {
      navigate('/leads');
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;
  
  // Stats - using new statuses approximately
  const activeClientsCount = myClients.length;
  const consultingCount = myClients.filter(c => settings?.statusConfig.preContract.some(s => s.key === c.status)).length;
  const contractedCount = myClients.filter(c => settings?.statusConfig.postContract.some(s => s.key === c.status)).length;

  const sortedClients = useMemo(() => {
    let filtered = myClients.filter(client => {
        const matchesOwner = !isAdmin || selectedOwnerId === 'all' || client.ownerId === selectedOwnerId;
        const matchesStatus = clientFilterStatus === 'all' || client.status === clientFilterStatus;
        const matchesSearch = client.clientName.toLowerCase().includes(clientSearch.toLowerCase()) || 
                              client.phone.includes(clientSearch) ||
                              client.caseId.toLowerCase().includes(clientSearch.toLowerCase());
        return matchesOwner && matchesStatus && matchesSearch;
    });

    return filtered.sort((a, b) => {
        let valA: any = a.consultDate;
        let valB: any = b.consultDate;
        
        if (clientSort.key === 'name') {
            valA = a.clientName;
            valB = b.clientName;
        } else if (clientSort.key === 'debt') {
            valA = a.debtAmount || 0;
            valB = b.debtAmount || 0;
        } else {
            // date
            valA = new Date(a.consultDate).getTime();
            valB = new Date(b.consultDate).getTime();
        }

        if (valA < valB) return clientSort.direction === 'asc' ? -1 : 1;
        if (valA > valB) return clientSort.direction === 'asc' ? 1 : -1;
        return 0;
    });
  }, [myClients, clientFilterStatus, clientSearch, clientSort, selectedOwnerId, isAdmin]);

  const handleSort = (key: 'date' | 'name' | 'debt') => {
      setClientSort(prev => ({
          key,
          direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
      }));
  };

  const getStatusBadge = (status: string) => {
    if (!settings) return <span className="bg-slate-800 text-slate-400 px-2 py-1 rounded text-xs">{status}</span>;
    
    const allStatuses = [...settings.statusConfig.preContract, ...settings.statusConfig.postContract];
    const statusConfig = allStatuses.find(s => s.key === status);
    
    if (statusConfig) {
        return <span className={`px-2.5 py-1 rounded text-xs font-medium text-white ${statusConfig.color} opacity-90`}>{statusConfig.label}</span>;
    }
    return <span className="bg-slate-800 text-slate-400 px-2 py-1 rounded text-xs">{status}</span>;
  };

  const gridColsClass = isAdmin ? 'grid-cols-12' : 'grid-cols-10';

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      
      {/* Header & Stats */}
      <div className="flex flex-col md:flex-row justify-between items-end gap-6">
        <div>
            <h1 className="text-3xl font-bold text-white tracking-tight mb-2">대시보드</h1>
            <p className="text-slate-400">오늘도 성공적인 상담을 응원합니다, {user?.name}님.</p>
        </div>
        <div className="flex gap-4 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex items-center gap-4 min-w-[160px] flex-shrink-0">
                <div className="p-3 bg-blue-900/20 rounded-lg text-blue-400"><Users size={20} /></div>
                <div><p className="text-xs text-slate-500 font-bold uppercase">총 고객</p><p className="text-2xl font-bold text-white">{activeClientsCount}</p></div>
            </div>
            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex items-center gap-4 min-w-[160px] flex-shrink-0">
                <div className="p-3 bg-indigo-900/20 rounded-lg text-indigo-400"><Activity size={20} /></div>
                <div><p className="text-xs text-slate-500 font-bold uppercase">상담 진행</p><p className="text-2xl font-bold text-white">{consultingCount}</p></div>
            </div>
            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex items-center gap-4 min-w-[160px] flex-shrink-0">
                <div className="p-3 bg-emerald-900/20 rounded-lg text-emerald-400"><CheckCircle size={20} /></div>
                <div><p className="text-xs text-slate-500 font-bold uppercase">수임 완료</p><p className="text-2xl font-bold text-white">{contractedCount}</p></div>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Section: My Client List (2/3 Width) */}
        <div className="lg:col-span-2 space-y-6">
            <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-xl overflow-hidden flex flex-col h-[600px]">
                <div className="p-5 border-b border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-800/30">
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                        <Users size={20} className="text-blue-500" /> {isAdmin ? '전체 고객 리스트' : '나의 고객 리스트'}
                    </h2>
                    <div className="flex gap-2 w-full sm:w-auto">
                        <div className="relative flex-1 sm:flex-none">
                            <Search className="absolute left-3 top-2.5 text-slate-500" size={16} />
                            <input 
                                type="text" 
                                placeholder="이름, 연락처 검색" 
                                className="w-full sm:w-48 pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:ring-1 focus:ring-blue-500 placeholder-slate-600"
                                value={clientSearch}
                                onChange={e => setClientSearch(e.target.value)}
                            />
                        </div>
                        {isAdmin && (
                          <select 
                              className="bg-slate-950 border border-slate-700 text-slate-300 text-sm rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-blue-500"
                              value={selectedOwnerId}
                              onChange={e => setSelectedOwnerId(e.target.value)}
                          >
                              <option value="all">모든 담당자</option>
                              {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                          </select>
                        )}
                        <select 
                            className="bg-slate-950 border border-slate-700 text-slate-300 text-sm rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-blue-500"
                            value={clientFilterStatus}
                            onChange={e => setClientFilterStatus(e.target.value)}
                        >
                            <option value="all">전체 상태</option>
                            {settings?.statusConfig.preContract.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
                            {settings?.statusConfig.postContract.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
                        </select>
                    </div>
                </div>

                {/* Table Header (Desktop) */}
                <div className={`hidden md:grid ${gridColsClass} bg-slate-950 border-b border-slate-800 px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider`}>
                    <div className="col-span-3 flex items-center gap-1 cursor-pointer hover:text-slate-300" onClick={() => handleSort('name')}>
                        고객명 / ID <ArrowUpDown size={12} />
                    </div>
                    {isAdmin && <div className="col-span-2">담당자</div>}
                    <div className={isAdmin ? "col-span-2" : "col-span-3"}>연락처</div>
                    <div className="col-span-2 text-center">상태</div>
                    <div className="col-span-2 flex items-center gap-1 cursor-pointer hover:text-slate-300 justify-end" onClick={() => handleSort('date')}>
                        최근 활동 <ArrowUpDown size={12} />
                    </div>
                    <div className="col-span-1 text-right">액션</div>
                </div>

                {/* List Body */}
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {clientsLoading ? (
                        <div className="flex flex-col items-center justify-center h-full text-slate-500">
                            <RefreshCw className="animate-spin mb-2" size={24} />
                            <p>데이터 불러오는 중...</p>
                        </div>
                    ) : sortedClients.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-slate-500">
                            <User size={32} className="mb-2 opacity-50" />
                            <p>조회된 고객이 없습니다.</p>
                        </div>
                    ) : (
                        <>
                            {/* Desktop View */}
                            <div className="hidden md:block divide-y divide-slate-800">
                                {sortedClients.map(client => (
                                    <div key={client.caseId} className={`grid ${gridColsClass} items-center px-6 py-4 hover:bg-slate-800/30 transition-colors group`}>
                                        <div className="col-span-3">
                                            <p className="font-bold text-white text-sm group-hover:text-blue-400 transition-colors">{client.clientName}</p>
                                            <p className="text-xs text-slate-500 mt-0.5">{client.caseId}</p>
                                        </div>
                                        {isAdmin && <div className="col-span-2 text-sm text-slate-400">{client.ownerName}</div>}
                                        <div className={`${isAdmin ? 'col-span-2' : 'col-span-3'} flex items-center gap-2 text-slate-400 text-sm`}>
                                            <Phone size={14} /> {client.phone}
                                        </div>
                                        <div className="col-span-2 text-center">
                                            {getStatusBadge(client.status)}
                                        </div>
                                        <div className="col-span-2 text-right text-sm text-slate-400">
                                            {client.consultDate}
                                        </div>
                                        <div className="col-span-1 flex justify-end">
                                            <Link 
                                                to={`/case/${client.caseId}`}
                                                className="p-2 bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-300 rounded-md transition-all"
                                            >
                                                <ChevronRight size={14} />
                                            </Link>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            
                            {/* Mobile Card View */}
                            <div className="md:hidden divide-y divide-slate-800">
                                {sortedClients.map(client => (
                                    <div key={client.caseId} className="p-4 hover:bg-slate-800/30 transition-colors">
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <p className="font-bold text-white text-lg">{client.clientName}</p>
                                                <p className="text-xs text-slate-500">{client.caseId}</p>
                                            </div>
                                            {getStatusBadge(client.status)}
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 text-sm text-slate-400 mb-3">
                                            <div className="flex items-center gap-2"><Phone size={14}/> {client.phone}</div>
                                            <div className="flex items-center gap-2 text-right justify-end"><Clock size={14}/> {client.consultDate}</div>
                                            {isAdmin && <div className="col-span-2 text-xs text-slate-500">담당: {client.ownerName}</div>}
                                        </div>
                                        <Link 
                                            to={`/case/${client.caseId}`}
                                            className="w-full flex items-center justify-center gap-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm font-bold transition-colors"
                                        >
                                            상세 보기 <ChevronRight size={16} />
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>
                
                <div className="p-3 bg-slate-950 border-t border-slate-800 text-center text-xs text-slate-500">
                    총 {sortedClients.length}명의 고객이 조회되었습니다.
                </div>
            </div>
        </div>

        {/* Right Section: Actions & Notifications (1/3 Width) */}
        <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-lg">
                <h3 className="font-bold text-white mb-4">빠른 실행</h3>
                <div className="space-y-3">
                    <button 
                        onClick={() => navigate('/intake')}
                        className="w-full flex items-center justify-between p-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-lg shadow-indigo-900/20 transition-all group"
                    >
                        <span className="font-bold flex items-center gap-2"><PlusCircle size={20} /> 신규 상담 접수</span>
                        <ArrowRight size={18} className="opacity-70 group-hover:translate-x-1 transition-transform" />
                    </button>
                    <button 
                        onClick={() => navigate('/leads')}
                        className="w-full flex items-center justify-between p-4 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl border border-slate-700 transition-all group"
                    >
                        <span className="font-bold flex items-center gap-2"><FileBarChart size={20} className="text-blue-400" /> 영업 DB 관리</span>
                        <ArrowRight size={18} className="text-slate-500 group-hover:text-white transition-colors" />
                    </button>
                </div>
            </div>

            {/* Automation Widget */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-6 rounded-2xl border border-slate-700 shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10"><RefreshCw size={100} className="text-white" /></div>
                <div className="relative z-10">
                    <h3 className="font-bold text-white mb-2 flex items-center gap-2"><Activity size={18} className="text-emerald-400" /> 사건 자동 추적</h3>
                    <p className="text-xs text-slate-400 mb-4">나의사건검색 자동화를 위해 사건번호를 등록하세요.</p>
                    <form onSubmit={handleRegisterAutomation} className="space-y-2">
                        <input 
                            type="text" 
                            placeholder="고객명"
                            className="w-full bg-slate-950/50 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:ring-1 focus:ring-emerald-500"
                            value={autoClient}
                            onChange={e => setAutoClient(e.target.value)}
                        />
                        <input 
                            type="text" 
                            placeholder="2025개회12345"
                            className="w-full bg-slate-950/50 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:ring-1 focus:ring-emerald-500"
                            value={autoCaseNum}
                            onChange={e => setAutoCaseNum(e.target.value)}
                        />
                        <button 
                            type="submit" 
                            disabled={registering}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-lg text-sm transition-colors flex justify-center items-center gap-2"
                        >
                            {registering ? <RefreshCw className="animate-spin" size={14} /> : '추적 등록'}
                        </button>
                    </form>
                </div>
            </div>

            {/* Notifications */}
            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-lg">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-white flex items-center gap-2"><Bell size={18} className="text-orange-400" /> 알림 ({unreadCount})</h3>
                    <Link to="/settings" className="text-xs text-slate-500 hover:text-white">설정</Link>
                </div>
                <div className="space-y-3 max-h-[300px] overflow-y-auto custom-scrollbar pr-1">
                    {notifications.length === 0 ? (
                        <p className="text-center text-xs text-slate-600 py-4">새로운 알림이 없습니다.</p>
                    ) : (
                        notifications.slice(0, 5).map(noti => (
                            <div 
                                key={noti.id} 
                                onClick={() => handleNotificationClick(noti)}
                                className={`p-3 rounded-lg border cursor-pointer transition-all ${noti.read ? 'bg-slate-950 border-slate-800 opacity-60' : 'bg-slate-800 border-slate-700 hover:bg-slate-700'}`}
                            >
                                <p className="text-sm text-slate-200 line-clamp-2">{noti.message}</p>
                                <p className="text-[10px] text-slate-500 mt-1 text-right">{new Date(noti.createdAt).toLocaleDateString()}</p>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
      </div>

      {/* Today's Schedule Section */}
      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-lg">
        <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <Calendar size={20} className="text-orange-500" /> 오늘 일정
        </h2>
        
        {eventsLoading ? (
            <div className="text-center py-8 text-slate-500">
                <RefreshCw className="animate-spin mx-auto mb-2" />
                일정을 불러오는 중입니다...
            </div>
        ) : todayEvents.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
                <p>오늘 예정된 일정이 없습니다.</p>
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {todayEvents.map(event => (
                    <div key={event.id} className="flex items-start gap-4 p-4 bg-slate-950/50 rounded-xl border border-slate-800 hover:border-slate-700 transition-colors">
                        <div className={`p-3 rounded-lg ${event.type === 'court' ? 'bg-red-900/20 text-red-400' : event.type === 'payment' ? 'bg-emerald-900/20 text-emerald-400' : 'bg-blue-900/20 text-blue-400'}`}>
                            {event.type === 'court' ? <Gavel size={20} /> : event.type === 'payment' ? <DollarSign size={20} /> : <Clock size={20} />}
                        </div>
                        <div>
                            <p className="font-bold text-slate-200 text-sm">{event.title}</p>
                            <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-500">
                                <span className="flex items-center gap-1"><Clock size={12} /> {event.time || '시간미정'}</span>
                                <span className="flex items-center gap-1"><User size={12} /> {event.clientName}</span>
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

export default Dashboard;
