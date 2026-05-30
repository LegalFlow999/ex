import React, { useState, useEffect } from 'react';
import { fetchUsers, approveUser, deleteUser } from '../services/api';
import { User } from '../types';
import { Shield, Check, Clock, UserCheck, Trash2, AlertTriangle, Mail } from 'lucide-react';

// Confirmation Modal Component
const ConfirmationModal = ({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = '확인',
  isDestructive = false
}: {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  isDestructive?: boolean;
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 rounded-2xl shadow-xl border border-slate-700 w-full max-w-md">
        <div className="p-6 border-b border-slate-800 flex items-center gap-3">
          {isDestructive && <AlertTriangle className="text-red-500" size={24} />}
          <h3 className="text-lg font-bold text-white">{title}</h3>
        </div>
        <div className="p-6">
          <p className="text-slate-300 whitespace-pre-wrap">{message}</p>
        </div>
        <div className="p-4 bg-slate-800/50 rounded-b-2xl flex justify-end gap-3">
          <button onClick={onCancel} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-lg transition-colors">
            취소
          </button>
          <button 
            onClick={onConfirm} 
            className={`px-4 py-2 font-bold rounded-lg transition-colors ${isDestructive ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};


const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: (() => void) | null;
    isDestructive: boolean;
    confirmText: string;
  }>({ isOpen: false, title: '', message: '', onConfirm: null, isDestructive: false, confirmText: '확인' });

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await fetchUsers();
      setUsers(data);
    } catch (e) {
      console.error(e);
      alert('사용자 목록을 불러오는 데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = (userId: string) => {
    setModalState({
      isOpen: true,
      title: '가입 승인',
      message: '해당 사용자의 가입을 승인하시겠습니까?',
      isDestructive: false,
      confirmText: '승인하기',
      onConfirm: () => {
        const success = approveUser(userId);
        if (success) {
          setUsers(currentUsers =>
            currentUsers.map(u =>
              u.id === userId ? { ...u, status: 'approved' } : u
            )
          );
        } else {
          alert('사용자 승인에 실패했습니다.');
        }
        closeModal();
      }
    });
  };

  const handleDelete = (userId: string, userName: string) => {
    setModalState({
      isOpen: true,
      title: '사용자 강제 탈퇴',
      message: `'${userName}' 사용자를 정말로 강제 탈퇴시키겠습니까? 이 작업은 되돌릴 수 없습니다.`,
      isDestructive: true,
      confirmText: '강제 탈퇴',
      onConfirm: () => {
        const success = deleteUser(userId);
        if (success) {
          alert('사용자가 삭제되었습니다.');
          setUsers(currentUsers => currentUsers.filter(u => u.id !== userId));
        } else {
          alert('관리자 또는 보정 담당자 계정은 삭제할 수 없습니다.');
        }
        closeModal();
      }
    });
  };
  
  const closeModal = () => {
    setModalState({ isOpen: false, title: '', message: '', onConfirm: null, isDestructive: false, confirmText: '확인' });
  };

  const pendingUsers = users.filter(u => u.status === 'pending');
  const approvedUsers = users.filter(u => u.status === 'approved');

  return (
    <>
      <ConfirmationModal 
        isOpen={modalState.isOpen}
        title={modalState.title}
        message={modalState.message}
        onConfirm={() => modalState.onConfirm?.()}
        onCancel={closeModal}
        confirmText={modalState.confirmText}
        isDestructive={modalState.isDestructive}
      />
      <div className="max-w-5xl mx-auto space-y-8 pb-20">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-2">
            <Shield className="text-blue-500" size={32} /> 사용자 관리 (Admin)
          </h1>
          <p className="text-slate-400 mt-1">시스템 접속 권한을 관리합니다.</p>
        </div>

        {/* Pending Approval Section */}
        <div className="bg-slate-900 rounded-xl border border-orange-900/50 shadow-sm overflow-hidden">
          <div className="bg-orange-950/20 px-6 py-4 border-b border-orange-900/30 flex justify-between items-center">
             <h3 className="font-bold text-orange-400 flex items-center gap-2">
               <Clock size={20} /> 승인 대기 ({pendingUsers.length})
             </h3>
          </div>
          {loading ? (
            <div className="p-8 text-center text-slate-500">로딩 중...</div>
          ) : pendingUsers.length === 0 ? (
            <div className="p-8 text-center text-slate-500">대기 중인 요청이 없습니다.</div>
          ) : (
            <div className="divide-y divide-slate-800">
               {pendingUsers.map(user => (
                 <div key={user.id} className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                   <div>
                     <p className="font-bold text-white text-lg">{user.name}</p>
                     <p className="text-sm text-slate-400 flex items-center gap-1"><Mail size={12}/> {user.email}</p>
                     <p className="text-xs text-slate-500 mt-1">요청일: {new Date(user.createdAt).toLocaleDateString()}</p>
                   </div>
                   <button 
                     onClick={() => handleApprove(user.id)}
                     className="w-full sm:w-auto flex items-center justify-center gap-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-bold shadow-md"
                   >
                     <Check size={16} /> 승인하기
                   </button>
                 </div>
               ))}
            </div>
          )}
        </div>

        {/* Approved Users List */}
        <div className="bg-slate-900 rounded-xl border border-slate-800 shadow-sm">
          <div className="px-6 py-4 border-b border-slate-800">
             <h3 className="font-bold text-white flex items-center gap-2">
               <UserCheck size={20} /> 승인된 사용자
             </h3>
          </div>
          
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
               <thead className="bg-slate-950">
                 <tr>
                   <th className="px-6 py-3 font-semibold text-slate-400">이름</th>
                   <th className="px-6 py-3 font-semibold text-slate-400">이메일</th>
                   <th className="px-6 py-3 font-semibold text-slate-400">권한</th>
                   <th className="px-6 py-3 font-semibold text-slate-400">상태</th>
                   <th className="px-6 py-3 font-semibold text-slate-400">관리</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-slate-800">
                 {approvedUsers.map(user => (
                   <tr key={user.id}>
                     <td className="px-6 py-4 font-medium text-slate-200">{user.name}</td>
                     <td className="px-6 py-4 text-slate-400">{user.email}</td>
                     <td className="px-6 py-4">
                       {user.role === 'admin' ? 
                         <span className="bg-purple-900/50 text-purple-300 px-2 py-0.5 rounded text-xs font-bold border border-purple-800">관리자</span> : 
                         user.role === 'correction_officer' ?
                         <span className="bg-teal-900/50 text-teal-300 px-2 py-0.5 rounded text-xs font-bold border border-teal-800">보정 담당자</span> :
                         <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded text-xs border border-slate-700">일반</span>
                       }
                     </td>
                     <td className="px-6 py-4 text-emerald-400 flex items-center gap-1">
                        <Check size={14} /> 정상
                     </td>
                     <td className="px-6 py-4">
                       {user.role === 'user' && (
                         <button
                           onClick={() => handleDelete(user.id, user.name)}
                           className="flex items-center gap-1.5 px-3 py-1 bg-red-900/30 text-red-300 rounded-md text-xs hover:bg-red-900/50 border border-red-800/50"
                         >
                           <Trash2 size={12} /> 강제 탈퇴
                         </button>
                       )}
                     </td>
                   </tr>
                 ))}
               </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden">
              <div className="divide-y divide-slate-800">
                 {approvedUsers.map(user => (
                   <div key={user.id} className="p-4 flex flex-col gap-3">
                     <div className="flex justify-between items-start">
                       <div>
                         <p className="font-bold text-slate-200 text-lg">{user.name}</p>
                         <p className="text-sm text-slate-400 mt-1 flex items-center gap-1"><Mail size={12}/> {user.email}</p>
                       </div>
                       {user.role === 'admin' ? 
                         <span className="bg-purple-900/50 text-purple-300 px-2 py-1 rounded text-xs font-bold border border-purple-800">관리자</span> : 
                         user.role === 'correction_officer' ?
                         <span className="bg-teal-900/50 text-teal-300 px-2 py-1 rounded text-xs font-bold border border-teal-800">보정 담당자</span> :
                         <span className="bg-slate-800 text-slate-300 px-2 py-1 rounded text-xs border border-slate-700">일반</span>
                       }
                     </div>
                     
                     <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/50">
                        <span className="text-emerald-400 flex items-center gap-1 text-sm font-bold">
                            <Check size={14} /> 정상 승인됨
                        </span>
                        {user.role === 'user' && (
                         <button
                           onClick={() => handleDelete(user.id, user.name)}
                           className="flex items-center gap-1.5 px-3 py-1.5 bg-red-900/30 text-red-300 rounded-lg text-xs hover:bg-red-900/50 border border-red-800/50 font-bold"
                         >
                           <Trash2 size={12} /> 강제 탈퇴
                         </button>
                       )}
                     </div>
                   </div>
                 ))}
               </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default AdminUsersPage;
