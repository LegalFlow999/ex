import React, { useState, useEffect } from 'react';
import { X, Plus } from 'lucide-react';

interface AddStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (key: string, label: string) => void;
  existingKeys: string[];
}

const AddStatusModal: React.FC<AddStatusModalProps> = ({ isOpen, onClose, onAdd, existingKeys }) => {
  const [label, setLabel] = useState('');
  const [key, setKey] = useState('');
  const [keyError, setKeyError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setLabel('');
      setKey('');
      setKeyError('');
    }
  }, [isOpen]);

  const handleKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newKey = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
    setKey(newKey);
    if (existingKeys.includes(newKey)) {
      setKeyError('이미 사용 중인 키입니다.');
    } else if (newKey.length === 0) {
        setKeyError('키를 입력해야 합니다.');
    } else {
      setKeyError('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (label.trim() && key.trim() && !keyError) {
      onAdd(key.trim(), label.trim());
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-slate-900 w-full max-w-md rounded-2xl shadow-2xl border border-slate-700">
        <div className="p-5 border-b border-slate-800 flex justify-between items-center">
          <h3 className="font-bold text-white text-lg">새 진행 상태 추가</h3>
          <button onClick={onClose} className="p-1 rounded-full text-slate-400 hover:bg-slate-700">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            <div>
              <label htmlFor="statusLabel" className="block text-sm font-medium text-slate-400 mb-2">상태 명칭 (라벨)</label>
              <input
                id="statusLabel"
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-full p-3 bg-slate-950 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-600 focus:ring-2 focus:ring-blue-500"
                placeholder="예: 고객 방문 상담"
                required
                autoFocus
              />
            </div>
            <div>
              <label htmlFor="statusKey" className="block text-sm font-medium text-slate-400 mb-2">상태 키 (고유값)</label>
              <input
                id="statusKey"
                type="text"
                value={key}
                onChange={handleKeyChange}
                className={`w-full p-3 bg-slate-950 border rounded-lg text-slate-200 placeholder-slate-600 focus:ring-2 focus:ring-blue-500 ${keyError ? 'border-red-500' : 'border-slate-700'}`}
                placeholder="예: client_visit (영문, 숫자, _만 가능)"
                required
              />
              {keyError && <p className="text-xs text-red-400 mt-1">{keyError}</p>}
            </div>
          </div>
          <div className="p-4 bg-slate-800/50 rounded-b-2xl flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-lg">
              취소
            </button>
            <button type="submit" disabled={!!keyError || !label || !key} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg flex items-center gap-2 disabled:opacity-50">
              <Plus size={16} /> 추가하기
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddStatusModal;
