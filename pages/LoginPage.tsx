
import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, X, Send, User, Smartphone, Sparkles, Shield, UserCircle, Briefcase } from 'lucide-react';
import { sendPasswordResetEmail } from '../services/api';

const LoginPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'consultant' | 'client'>('consultant');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, loginAsClient } = useAuth();
  const navigate = useNavigate();
  
  // Forgot Password State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (activeTab === 'consultant') {
        await login({ email, password });
        navigate('/');
      } else {
        await loginAsClient({ phone, password });
        navigate('/portal');
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) return;
    setForgotLoading(true);
    try {
      await sendPasswordResetEmail(forgotEmail);
      setForgotMessage('비밀번호 재설정 링크가 이메일로 전송되었습니다.');
    } catch (e) {
      setForgotMessage('이메일 전송에 실패했습니다.');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-2 mb-2">
            <div className="p-2 bg-blue-600 rounded-xl shadow-lg shadow-blue-900/50">
                <Shield className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-black text-white tracking-tight">Legal Flow</h1>
        </div>
        <p className="text-slate-400 font-medium">개인회생 및 파산 법률 사무 자동화 솔루션</p>
      </div>

      <div className="bg-slate-900 rounded-3xl shadow-2xl w-full max-w-md border border-slate-800 overflow-hidden">
        {/* Tab Switcher */}
        <div className="flex p-2 bg-slate-950/50 border-b border-slate-800">
            <button 
                onClick={() => { setActiveTab('consultant'); setError(''); }}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold transition-all ${activeTab === 'consultant' ? 'bg-slate-800 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
            >
                <Briefcase size={16} /> 전문가 로그인
            </button>
            <button 
                onClick={() => { setActiveTab('client'); setError(''); }}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold transition-all ${activeTab === 'client' ? 'bg-slate-800 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
            >
                <UserCircle size={16} /> 의뢰인 포털
            </button>
        </div>

        <div className="p-8">
            {error && (
            <div className="bg-red-900/20 text-red-400 border border-red-900/50 p-3 rounded-xl text-sm mb-6 flex items-center gap-2">
                <AlertCircle size={16}/> {error}
            </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
            {activeTab === 'consultant' ? (
                <div>
                    <label className="block text-sm font-bold text-slate-400 mb-2">이메일 계정</label>
                    <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Mail size={18} className="text-slate-600" />
                    </div>
                    <input
                        type="email"
                        required
                        className="w-full pl-11 p-3.5 bg-slate-950 border border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-600 text-white placeholder-slate-600 outline-none transition-all"
                        placeholder="admin@rehab.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                    </div>
                </div>
            ) : (
                <div>
                    <label className="block text-sm font-bold text-slate-400 mb-2">휴대폰 번호</label>
                    <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Smartphone size={18} className="text-slate-600" />
                    </div>
                    <input
                        type="tel"
                        required
                        className="w-full pl-11 p-3.5 bg-slate-950 border border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-600 text-white placeholder-slate-600 outline-none transition-all"
                        placeholder="010-1234-5678"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                    />
                    </div>
                </div>
            )}

            <div>
                <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-bold text-slate-400">비밀번호</label>
                    {activeTab === 'consultant' && (
                        <button 
                            type="button" 
                            onClick={() => setShowForgotModal(true)}
                            className="text-xs text-blue-500 hover:text-blue-400 font-bold"
                        >
                            비밀번호를 잊으셨나요?
                        </button>
                    )}
                </div>
                <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock size={18} className="text-slate-600" />
                </div>
                <input
                    type="password"
                    required
                    className="w-full pl-11 p-3.5 bg-slate-950 border border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-600 text-white placeholder-slate-600 outline-none transition-all"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
                </div>
            </div>

            <button
                type="submit"
                className="w-full py-4 bg-blue-600 text-white font-black rounded-2xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-900/30 active:scale-[0.98]"
            >
                {activeTab === 'consultant' ? '전문가 모드 입장' : '나의 사건 확인하기'}
            </button>
            </form>

            <div className="mt-8 pt-6 border-t border-slate-800/50 flex flex-col gap-4">
                {activeTab === 'consultant' ? (
                    <>
                        <div className="bg-blue-900/10 p-4 rounded-2xl border border-blue-900/30 text-left">
                            <p className="text-xs text-blue-400 font-bold mb-2 flex items-center gap-1"><Sparkles size={12}/> 전문가 데모 계정</p>
                            <div className="flex flex-col gap-2">
                                <button
                                    type="button"
                                    onClick={() => { setEmail('admin@rehab.com'); setPassword('1234'); }}
                                    className="flex items-center justify-between p-2.5 bg-slate-950/50 hover:bg-slate-950 rounded-xl text-[11px] border border-slate-800 text-slate-300 hover:text-white transition-all text-left"
                                >
                                    <span>🛡️ <strong>시스템 관리자</strong> (admin@rehab.com)</span>
                                    <span className="text-[10px] text-blue-400 font-bold bg-blue-950/50 px-2 py-0.5 rounded-md border border-blue-900/30">자동 입력</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setEmail('kim@rehab.com'); setPassword('1234'); }}
                                    className="flex items-center justify-between p-2.5 bg-slate-950/50 hover:bg-slate-950 rounded-xl text-[11px] border border-slate-800 text-slate-300 hover:text-white transition-all text-left"
                                >
                                    <span>💬 <strong>김상담 상담원</strong> (kim@rehab.com)</span>
                                    <span className="text-[10px] text-blue-400 font-bold bg-blue-950/50 px-2 py-0.5 rounded-md border border-blue-900/30">자동 입력</span>
                                </button>
                            </div>
                            <p className="text-[10px] text-slate-500 mt-2">비밀번호는 아무 문자나 입력하셔도 됩니다.</p>
                        </div>
                        <div className="text-center text-sm">
                            <span className="text-slate-500">계정이 없으신가요? </span>
                            <Link to="/signup" className="text-blue-500 font-bold hover:underline">
                                회원가입 요청
                            </Link>
                        </div>
                    </>
                ) : (
                    <div className="bg-blue-900/10 p-4 rounded-2xl border border-blue-900/30">
                        <p className="text-xs text-blue-400 font-bold mb-1 flex items-center gap-1"><Sparkles size={12}/> 의뢰인 데모 계정</p>
                        <p className="text-[11px] text-slate-400 leading-relaxed">번호: 010-1234-5678 / 비번: 1234<br/>로그인하여 의뢰인 포털의 UI와 진행 상황 확인 기능을 체험해보실 수 있습니다.</p>
                    </div>
                )}
                
                <div className="text-[10px] text-center text-slate-700 uppercase tracking-widest font-bold">
                    powered by Gemini AI Engine
                </div>
            </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-50 backdrop-blur-md">
          <div className="bg-slate-900 w-full max-w-sm p-8 rounded-3xl border border-slate-800 shadow-2xl relative">
             <button onClick={() => { setShowForgotModal(false); setForgotMessage(''); }} className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors">
               <X size={24} />
             </button>
             <h3 className="text-xl font-black text-white mb-2">비밀번호 재설정</h3>
             <p className="text-sm text-slate-400 mb-8 leading-relaxed">등록된 전문가 이메일을 입력하세요.<br/>재설정 가이드를 전송해 드립니다.</p>
             
             {forgotMessage ? (
               <div className="text-center py-6 animate-fade-in">
                 <div className="w-16 h-16 bg-emerald-900/30 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-800">
                   <Send className="text-emerald-400 w-8 h-8" />
                 </div>
                 <p className="text-emerald-400 font-bold">{forgotMessage}</p>
                 <button onClick={() => { setShowForgotModal(false); setForgotMessage(''); }} className="mt-8 text-slate-400 hover:text-white text-sm font-bold border-b border-slate-700 pb-1">
                   로그인 화면으로
                 </button>
               </div>
             ) : (
               <form onSubmit={handleForgotPassword} className="space-y-4">
                  <input 
                    type="email" 
                    placeholder="email@example.com"
                    className="w-full p-4 bg-slate-950 border border-slate-700 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                    value={forgotEmail}
                    onChange={e => setForgotEmail(e.target.value)}
                    required
                    autoFocus
                  />
                  <button 
                    type="submit"
                    disabled={forgotLoading}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-2xl transition-all shadow-lg shadow-blue-900/30 disabled:opacity-50"
                  >
                    {forgotLoading ? '처리 중...' : '재설정 메일 발송'}
                  </button>
               </form>
             )}
          </div>
        </div>
      )}
    </div>
  );
};

const AlertCircle = ({ size, className }: { size: number, className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
);

export default LoginPage;
