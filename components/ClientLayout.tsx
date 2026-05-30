
import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
    LayoutDashboard, FileText, CreditCard, Calendar, 
    LogOut, Shield, Menu, X, Bell, User as UserIcon, MessageCircle 
} from 'lucide-react';

interface ClientLayoutProps {
    children: React.ReactNode;
}

const ClientLayout: React.FC<ClientLayoutProps> = ({ children }) => {
    const { user, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const navItems = [
        { name: '홈', icon: LayoutDashboard, path: '/portal' },
        { name: '서류함', icon: FileText, path: '/portal/documents' },
        { name: '캘린더', icon: Calendar, path: '/portal/calendar' },
        { name: '수임료', icon: CreditCard, path: '/portal/fees' },
    ];

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col font-sans">
            {/* Header */}
            <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 sticky top-0 z-30 backdrop-blur-md bg-slate-900/80">
                <div className="max-w-4xl mx-auto flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-900/30">
                            <Shield className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-xl font-black text-white tracking-tight">Client Portal</span>
                    </div>
                    
                    <div className="flex items-center gap-3">
                        <button className="p-2 text-slate-400 hover:text-white transition-colors relative">
                            <Bell size={20}/>
                            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
                        </button>
                        <button 
                            onClick={handleLogout}
                            className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-900/10 rounded-xl transition-all"
                            title="로그아웃"
                        >
                            <LogOut size={20}/>
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 p-6 md:p-10">
                {children}
            </main>

            {/* Mobile Bottom Navigation */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 px-2 py-3 flex justify-around items-center z-30 rounded-t-3xl shadow-2xl">
                {navItems.map(item => {
                    const isActive = location.pathname === item.path;
                    return (
                        <Link 
                            key={item.name} 
                            to={item.path}
                            className={`flex flex-col items-center gap-1.5 px-4 py-1 transition-all ${isActive ? 'text-blue-500 scale-110' : 'text-slate-500'}`}
                        >
                            <item.icon size={22} className={isActive ? 'fill-blue-500/10' : ''} />
                            <span className="text-[10px] font-black uppercase tracking-tighter">{item.name}</span>
                        </Link>
                    );
                })}
                <button className="flex flex-col items-center gap-1.5 text-slate-500">
                    <MessageCircle size={22}/>
                    <span className="text-[10px] font-black uppercase tracking-tighter">상담</span>
                </button>
            </nav>

            {/* Desktop Navigation Helper */}
            <div className="hidden md:block fixed left-10 top-1/2 -translate-y-1/2 space-y-4">
                 {navItems.map(item => {
                    const isActive = location.pathname === item.path;
                    return (
                        <Link 
                            key={item.name} 
                            to={item.path}
                            className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-xl group relative ${isActive ? 'bg-blue-600 text-white shadow-blue-900/50' : 'bg-slate-900 text-slate-500 hover:text-white hover:bg-slate-800'}`}
                        >
                            <item.icon size={24}/>
                            <span className="absolute left-full ml-4 px-3 py-1.5 bg-slate-800 text-white text-xs font-bold rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap">
                                {item.name}
                            </span>
                        </Link>
                    );
                })}
            </div>
        </div>
    );
};

export default ClientLayout;
