import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  isDestructive?: boolean;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = '확인',
  isDestructive = false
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

export default ConfirmationModal;
