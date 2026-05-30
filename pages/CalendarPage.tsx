import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Calendar as CalIcon, Clock, User, AlertCircle, Gavel, Filter } from 'lucide-react';
import { fetchCalendarEvents, fetchUsers, fetchMyClients } from '../services/api';
import { CalendarEvent, User as UserType, DashboardClient } from '../types';
import { useAuth } from '../contexts/AuthContext';

const CalendarPage: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [users, setUsers] = useState<UserType[]>([]);
  const [clients, setClients] = useState<DashboardClient[]>([]);
  const [loading, setLoading] = useState(true);
  
  const { user, isAdmin } = useAuth();
  const [selectedUserId, setSelectedUserId] = useState<string>(''); // '' for All Users

  useEffect(() => {
    const loadAllData = async () => {
        if (!user) return;
        setLoading(true);
        try {
            const targetUserId = isAdmin ? selectedUserId || undefined : user.id;
            const [eventsData, clientsData, usersData] = await Promise.all([
                fetchCalendarEvents(targetUserId),
                fetchMyClients(targetUserId),
                isAdmin ? fetchUsers() : Promise.resolve([])
            ]);
            setEvents(eventsData);
            setClients(clientsData);
            if (isAdmin) {
                setUsers(usersData.filter(u => u.status === 'approved'));
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    if (user) {
        loadAllData();
    }
  }, [user, isAdmin, selectedUserId]);

  const clientNameToCaseIdMap = useMemo(() => {
    const map = new Map<string, string>();
    clients.forEach(client => {
      if (!map.has(client.clientName)) {
        map.set(client.clientName, client.caseId);
      }
    });
    return map;
  }, [clients]);
  
  const todaysEvents = events.filter(e => e.date === selectedDate);

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'done': return 'bg-emerald-900/50 text-emerald-400 border border-emerald-800';
      case 'overdue': return 'bg-red-900/50 text-red-400 border border-red-800';
      default: return 'bg-blue-900/50 text-blue-400 border border-blue-800';
    }
  };

  const getIcon = (type: string) => {
    if (type === 'court') return <Gavel size={14} className="text-orange-400" />;
    if (type === 'payment') return <span className="text-emerald-400">₩</span>;
    return <Clock size={14} />;
  }

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const days = [];
  for (let i = 0; i < firstDayOfMonth; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(new Date(year, month, i));

  const handlePrevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      <div className="flex items-center justify-between">
        <div>
           <h1 className="text-3xl font-bold text-white">일정 캘린더</h1>
           <p className="text-slate-400 mt-1">{isAdmin ? '팀 전체의 일정을 확인합니다.' : '나의 상담, 법원 기일 및 수임료 납부일을 관리합니다.'}</p>
        </div>
      </div>
      
      {isAdmin && (
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex items-center gap-4">
          <div className="flex items-center gap-2 text-slate-400 text-sm font-medium">
            <Filter size={18} className="text-slate-500" /> 담당자 필터:
          </div>
          <select 
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-slate-300 text-sm rounded-lg px-3 py-2 focus:ring-1 focus:ring-blue-500 outline-none"
          >
            <option value="">모든 사용자</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-slate-900 rounded-2xl shadow-lg border border-slate-800 p-6 min-h-[400px]">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <CalIcon className="text-blue-500" /> {selectedDate} 일정
            </h2>
            {loading ? (
               <div className="text-center py-12 text-slate-500">일정을 불러오는 중...</div>
            ) : todaysEvents.length === 0 ? (
              <div className="text-center py-12 text-slate-600 flex flex-col items-center">
                <span className="block text-4xl mb-2 opacity-50">📅</span>
                <span>일정이 없습니다.</span>
              </div>
            ) : (
              <div className="space-y-3">
                {todaysEvents.map(event => {
                  const caseId = clientNameToCaseIdMap.get(event.clientName);
                  const eventContent = (
                    <>
                      <div className={`w-1.5 h-12 rounded-full mr-4 ${event.type === 'court' ? 'bg-orange-500' : event.type === 'payment' ? 'bg-emerald-500' : 'bg-blue-500'}`}></div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                           <h3 className="font-bold text-slate-200 text-lg">{event.title}</h3>
                           <span className={`text-xs px-2 py-1 rounded-full font-medium ${getStatusColor(event.status)}`}>
                             {event.status === 'overdue' ? '지연됨' : (event.status === 'done' ? '완료' : '예정')}
                           </span>
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm text-slate-500">
                          {event.time && <span className="flex items-center gap-1"><Clock size={14} /> {event.time}</span>}
                          <span className="flex items-center gap-1"><User size={14} /> {event.clientName}</span>
                          {isAdmin && event.ownerName && <span className="font-bold text-slate-400">{event.ownerName}</span>}
                          {event.type === 'court' && <span className="flex items-center gap-1 text-orange-400 font-medium ml-2"><Gavel size={12} /> 법원기일</span>}
                        </div>
                      </div>
                    </>
                  );

                  if (caseId) {
                    return (
                      <Link to={`/case/${caseId}`} key={event.id} className="flex items-center p-4 bg-slate-950/50 rounded-xl hover:bg-slate-800 transition-all border border-slate-800 cursor-pointer">
                        {eventContent}
                      </Link>
                    );
                  }

                  return (
                    <div key={event.id} className="flex items-center p-4 bg-slate-950/50 rounded-xl border border-slate-800">
                      {eventContent}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-2xl p-6 shadow-lg border border-indigo-900/50">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
               <AlertCircle size={20} className="text-indigo-400" /> 자동화 알림
            </h3>
            <div className="space-y-4">
               {/* Show upcoming fee events specifically */}
               {events.filter(e => e.type === 'payment' && e.status !== 'done').slice(0, 2).map(e => (
                 <div key={e.id} className="bg-slate-950/50 p-4 rounded-xl border border-slate-800">
                   <p className="text-sm font-medium text-indigo-300 mb-1">수임료 입금 예정</p>
                   <p className="font-bold">{e.clientName}님 ({e.date})</p>
                 </div>
               ))}
               {/* Show upcoming court events */}
               {events.filter(e => e.type === 'court').slice(0, 2).map(e => (
                 <div key={e.id} className="bg-slate-950/50 p-4 rounded-xl border border-slate-800">
                   <p className="text-sm font-medium text-orange-300 mb-1">법원 기일</p>
                   <p className="font-bold">{e.title}</p>
                   <p className="text-xs text-slate-500 mt-1">{e.date} {e.time}</p>
                 </div>
               ))}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-900 rounded-2xl shadow-lg border border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/30">
           <h2 className="font-bold text-lg text-white">월간 달력</h2>
           <div className="flex items-center gap-4 text-slate-300">
             <button onClick={handlePrevMonth} className="p-1 hover:bg-slate-800 rounded-full"><ChevronLeft size={20} /></button>
             <span className="text-lg font-bold min-w-[100px] text-center">{year}년 {month + 1}월</span>
             <button onClick={handleNextMonth} className="p-1 hover:bg-slate-800 rounded-full"><ChevronRight size={20} /></button>
           </div>
        </div>
        
        <div className="grid grid-cols-7 border-b border-slate-800">
           {['일', '월', '화', '수', '목', '금', '토'].map((day, idx) => (
             <div key={day} className={`py-3 text-center text-sm font-semibold ${idx===0 ? 'text-red-400' : 'text-slate-500'}`}>
               {day}
             </div>
           ))}
        </div>
        
        <div className="grid grid-cols-7 auto-rows-fr bg-slate-900">
           {days.map((date, idx) => {
             if (!date) return <div key={idx} className="h-24 md:h-32 border-b border-r border-slate-800 bg-slate-950/20" />;
             const dateStr = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
             const isSelected = dateStr === selectedDate;
             const isToday = new Date().toISOString().split('T')[0] === dateStr;
             const dailyEvents = events.filter(e => e.date === dateStr);

             return (
               <div 
                 key={idx} 
                 onClick={() => setSelectedDate(dateStr)}
                 className={`
                   relative h-24 md:h-32 border-b border-r border-slate-800 p-2 cursor-pointer transition-colors
                   ${isSelected ? 'bg-slate-800 ring-1 ring-inset ring-blue-500/50' : 'hover:bg-slate-800/50'}
                 `}
               >
                 <div className={`
                   w-7 h-7 flex items-center justify-center rounded-full text-sm font-medium
                   ${isToday ? 'bg-blue-600 text-white' : (idx % 7 === 0 ? 'text-red-400' : 'text-slate-400')}
                 `}>
                   {date.getDate()}
                 </div>
                 <div className="mt-2 space-y-1">
                    {dailyEvents.slice(0, 3).map((e, i) => (
                      <div key={i} className={`text-[10px] px-1.5 py-0.5 rounded truncate bg-slate-950 border border-slate-700 flex items-center gap-1 ${e.type === 'court' ? 'text-orange-300' : e.type === 'payment' ? 'text-emerald-300' : 'text-slate-300'}`}>
                        {getIcon(e.type)}
                        {isAdmin && e.ownerName ? `${e.ownerName.slice(1)}: ${e.title}` : e.title}
                      </div>
                    ))}
                    {dailyEvents.length > 3 && (
                      <div className="text-[10px] text-center text-slate-500">+{dailyEvents.length - 3} more</div>
                    )}
                 </div>
               </div>
             );
           })}
        </div>
      </div>
    </div>
  );
};

export default CalendarPage;
