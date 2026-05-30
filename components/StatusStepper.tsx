import React from 'react';
import { Check, Circle } from 'lucide-react';
import { CaseStatus } from '../types';

interface StatusStepperProps {
  currentStatus: CaseStatus;
}

const StatusStepper: React.FC<StatusStepperProps> = ({ currentStatus }) => {
  const steps: { key: CaseStatus; label: string }[] = [
    { key: 'consulting', label: '상담' },
    { key: 'contract', label: '계약' },
    { key: 'filing', label: '신청' },
    { key: 'commencement', label: '개시' },
    { key: 'approval', label: '인가' },
  ];

  const currentIndex = steps.findIndex(s => s.key === currentStatus);

  return (
    <div className="w-full py-4">
      <div className="flex items-center justify-between relative">
        {/* Background Line */}
        <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-full h-1 bg-slate-800 rounded-full -z-10" />
        
        {/* Active Line Progress */}
        <div 
          className="absolute left-0 top-1/2 transform -translate-y-1/2 h-1 bg-blue-600 rounded-full -z-10 transition-all duration-500" 
          style={{ width: `${(currentIndex / (steps.length - 1)) * 100}%` }}
        />

        {steps.map((step, idx) => {
          const isActive = idx <= currentIndex;
          const isCurrent = idx === currentIndex;

          return (
            <div key={step.key} className="flex flex-col items-center gap-2">
              <div 
                className={`
                  w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300
                  ${isActive 
                    ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-900/50' 
                    : 'bg-slate-900 border-slate-700 text-slate-500'}
                `}
              >
                {isActive ? <Check size={14} strokeWidth={3} /> : <div className="w-2 h-2 rounded-full bg-slate-600" />}
              </div>
              <span 
                className={`text-xs font-medium transition-colors ${
                  isCurrent ? 'text-blue-400' : isActive ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default StatusStepper;