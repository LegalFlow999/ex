
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { fetchCalendarEvents } from '../services/api';
import { CalendarEvent } from '../types';
import { Calendar as CalIcon, Gavel, Clock, ArrowLeft, ChevronLeft, ChevronRight, CheckCircle2, History } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const ClientCalendar: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [currentDate, setCurrentDate] = useState(new Date());
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user && user.name) {
            loadEvents(user.name);
        }
    }, [user]);

    const loadEvents = async (clientName: string) => {
        setLoading(true);
        try {
            const data = await fetchCalendarEvents(clientName);
            setEvents(data);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const handlePrevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    const handleNextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(new Date(year, month, i));

    if (loading) return <div className="text-center p-12 text-slate-500">일정을 불러오는 중...</div>;

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-20">
            <div className="flex items-center gap-4">
                <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 transition-colors"><ArrowLeft/></button>
                <h1 className="text-3xl font-black text-white">일정 관리</h1>
            </div>

            {/* Calendar Controls */}
            <div className="bg-slate-900 rounded-3xl border border-slate-800 shadow-xl overflow-hidden">
                <div className="p-6 bg-slate-800/50 border-b border-slate-800 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <CalIcon size={20} className="text-blue-500"/>
                        <h3 className="font-bold text-white">{year}년 {month + 1}월</h3>
                    </div>
                    <div className="flex gap-1">
                        <button onClick={handlePrevMonth} className="p-2 hover:bg-slate-700 rounded-lg text-slate-400"><ChevronLeft/></button>
                        <button onClick={handleNextMonth} className="p-2 hover:bg-slate-700 rounded-lg text-slate-400"><ChevronRight/></button>
                    </div>
                </div>
                
                <div className="grid grid-cols-7 border-b border-slate-800 bg-slate-950/30">
                    {['일', '월', '화', '수', '목', '금', '토'].map((d, i) => (
                        <div key={d} className={`py-4 text-center text-xs font-black ${i === 0 ? 'text-red-500' : 'text-slate-500'}`}>{d}</div>
                    ))}
                </div>

                <div className="grid grid-cols-7">
                    {days.map((d, i) => {
                        if (!d) return <div key={i} className="aspect-square border-b border-r border-slate-800 bg-slate-950/20" />;
                        const dateStr = d.toISOString().split('T')[0];
                        const dayEvents = events.filter(e => e.date === dateStr);
                        const isToday = new Date().toISOString().split('T')[0] === dateStr;

                        return (
                            <div key={i} className={`aspect-square border-b border-r border-slate-800 p-2 hover:bg-slate-800/30 transition-colors ${isToday ? 'bg-blue-600/5' : ''}`}>
                                <span className={`text-xs font-bold ${isToday ? 'bg-blue-600 text-white w-6 h-6 flex items-center justify-center rounded-full' : (i % 7 === 0 ? 'text-red-500' : 'text-slate-400')}`}>
                                    {d.getDate()}
                                </span>
                                <div className="mt-2 space-y-1">
                                    {dayEvents.map(e => (
                                        <div key={e.id} className={`text-[9px] p-1 rounded border leading-tight truncate ${
                                            e.type === 'court' ? 'bg-orange-900/30 border-orange-800 text-orange-400' :
                                            e.type === 'payment' ? 'bg-emerald-900/30 border-emerald-800 text-emerald-400' :
                                            'bg-blue-900/30 border-blue-800 text-blue-400'
                                        }`}>
                                            {e.type === 'court' ? '⚖️ ' : e.type === 'payment' ? '₩ ' : '📅 '} {e.title}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Event Timeline (List) */}
            <div className="bg-slate-900 rounded-3xl border border-slate-800 shadow-lg overflow-hidden">
                <div className="p-6 bg-slate-800/50 border-b border-slate-800">
                    <h3 className="font-bold text-white flex items-center gap-2"><History size={20} className="text-slate-400"/> 상세 일정 타임라인</h3>
                </div>
                <div className="p-6">
                    {events.length === 0 ? (
                        <p className="text-center py-12 text-slate-500">예정된 일정이 없습니다.</p>
                    ) : (
                        <div className="space-y-6 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
                            {[...events].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map(event => (
                                <div key={event.id} className="relative pl-10">
                                    <div className={`absolute left-0 top-1.5 w-6.5 h-6.5 rounded-full border-4 border-slate-900 flex items-center justify-center ${
                                        event.type === 'court' ? 'bg-orange-600' : event.type === 'payment' ? 'bg-emerald-600' : 'bg-blue-600'
                                    }`}>
                                        {event.type === 'court' ? <Gavel size={12} className="text-white"/> : event.type === 'payment' ? <span className="text-[10px] text-white font-bold">₩</span> : <Clock size={12} className="text-white"/>}
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">{event.date} {event.time || ''}</p>
                                        <h4 className="font-bold text-white text-lg mt-1">{event.title}</h4>
                                        <div className="mt-2">
                                            {event.status === 'done' ? (
                                                <span className="text-[10px] px-2 py-0.5 bg-emerald-900/30 text-emerald-400 rounded-full border border-emerald-800">완료됨</span>
                                            ) : (
                                                <span className="text-[10px] px-2 py-0.5 bg-blue-900/30 text-blue-400 rounded-full border border-blue-800">진행예정</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ClientCalendar;
