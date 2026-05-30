import React, { useEffect, useState } from 'react';
import { LayoutDashboard, FileText, Settings, Menu, X, Phone, UserPlus, Calendar, LogOut, Shield, CreditCard, PenTool, Briefcase, Activity, MessageCircle } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { fetchSettings } from '../services/api';
import { User } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);
  const [companyLogo, setCompanyLogo] = useState<string | null>(null);
  const location = useLocation();
  const { user, logout, isAdmin } = useAuth();

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  useEffect(() => {
    // Load company logo
    const loadSettings = async () => {
      try {
        const settings = await fetchSettings();
        if (settings.companyLogo) {
          setCompanyLogo(settings.companyLogo);
        }
      } catch (e) {
        console.error("Failed to load settings in Layout");
      }
    };
    loadSettings();
  }, []);

  const navItems = [
    { name: '대시보드', icon: LayoutDashboard, path: '/' },
    { name: '영업 관리', icon: Briefcase, path: '/leads' },
    { name: '상담 접수', icon: UserPlus, path: '/intake' },
    { name: '일정 캘린더', icon: Calendar, path: '/calendar' },
    { name: '수임료 관리', icon: CreditCard, path: '/fees' },
    { name: '전자 계약', icon: PenTool, path: '/contracts' },
    { name: '상담 내역', icon: FileText, path: '/history' },
    { name: '통화 기록', icon: Phone, path: '/calls' },
    { name: '설정', icon: Settings, path: '/settings' },
  ];

  if (isAdmin) {
    navItems.push({ name: '사용자 관리', icon: Shield, path: '/admin/users' });
    navItems.push({ name: '활동 모니터링', icon: Activity, path: '/admin/activity' });
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col md:flex-row text-slate-200">
      {/* Mobile Header */}
      <div className="md:hidden bg-slate-900 border-b border-slate-800 p-4 flex justify-between items-center sticky top-0 z-20">
        {companyLogo ? (
            <img src={companyLogo} alt="Logo" className="h-8 object-contain" />
        ) : (
            <h1 className="text-xl font-bold text-white">Legal Flow</h1>
        )}
        <button onClick={toggleSidebar} className="p-2 text-slate-400">
          {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar */}
      <aside 
        className={`
          fixed inset-y-0 left-0 z-30 w-64 bg-slate-900 border-r border-slate-800 text-white transform transition-transform duration-200 ease-in-out
          md:relative md:translate-x-0
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="p-6 border-b border-slate-800 flex justify-between items-center h-20">
          {companyLogo ? (
             <div className="w-full flex items-center justify-start">
               <img src={companyLogo} alt="Logo" className="max-h-10 max-w-full object-contain" />
             </div>
          ) : (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold tracking-tight">Legal Flow</span>
            </div>
          )}
          <button onClick={toggleSidebar} className="md:hidden text-slate-400 hover:text-white">
            <X size={20} />
          </button>
        </div>
        <nav className="p-4 space-y-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
                  isActive 
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' 
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
                onClick={() => setIsSidebarOpen(false)}
              >
                <item.icon size={20} />
                <span className="font-medium">{item.name}</span>
              </Link>
            );
          })}
        </nav>
        
        {/* Helper Links */}
        <div className="p-4 border-t border-slate-800 space-y-2">
           <Link to="/landing" className="block text-xs text-slate-500 hover:text-blue-400">
             📢 광고 랜딩페이지 (외부용)
           </Link>
           <Link to="/chat" className="block text-xs text-slate-500 hover:text-blue-400 flex items-center gap-1">
             <MessageCircle size={12} /> AI 채팅 상담 (B2C)
           </Link>
        </div>

        {/* User Profile & Logout */}
        <div className="absolute bottom-0 w-full p-4 border-t border-slate-800 bg-slate-900">
          <div className="flex items-center justify-between">
            <Link to="/mypage" className="flex items-center space-x-3 group cursor-pointer flex-1" onClick={() => setIsSidebarOpen(false)}>
              <div className="w-9 h-9 rounded-full bg-slate-700 border border-slate-600 flex items-center justify-center font-bold text-white shadow-inner overflow-hidden">
                {(user as User)?.profileImage ? (
                  <img src={(user as User).profileImage} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  user?.name?.[0] || 'U'
                )}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-medium text-white truncate group-hover:text-blue-400 transition-colors">{user?.name}</p>
                <p className="text-xs text-slate-500">{isAdmin ? 'Administrator' : 'User'}</p>
              </div>
            </Link>
            <button 
              onClick={logout}
              title="로그아웃"
              className="p-2 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors ml-2"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto bg-slate-950 text-slate-200">
        {children}
      </main>
      
      {/* Overlay for mobile sidebar */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/80 z-20 md:hidden backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default Layout;