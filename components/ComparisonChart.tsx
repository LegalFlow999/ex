import React from 'react';
import { formatKoreanCurrency } from '../utils';

interface ComparisonChartProps {
  debtTotal: number;
  totalRepayment: number;
  liquidationValue: number;
}

const ComparisonChart: React.FC<ComparisonChartProps> = ({ debtTotal, totalRepayment, liquidationValue }) => {
  // Normalize values for width calculation (debtTotal is 100%)
  const maxVal = Math.max(debtTotal, totalRepayment, liquidationValue) || 1;
  
  const getPercent = (val: number) => Math.min(100, (val / maxVal) * 100);

  return (
    <div className="bg-slate-900 rounded-xl p-6 border border-slate-800 shadow-sm">
      <h3 className="text-lg font-bold text-white mb-6">변제 효율성 분석</h3>
      
      <div className="space-y-6">
        {/* Total Debt */}
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="text-slate-400">총 채무액</span>
            <span className="text-white font-bold">{formatKoreanCurrency(debtTotal)}</span>
          </div>
          <div className="h-4 w-full bg-slate-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-red-500 rounded-full" 
              style={{ width: `${getPercent(debtTotal)}%` }}
            />
          </div>
        </div>

        {/* Total Repayment */}
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="text-slate-400">총 변제금 (이자포함)</span>
            <span className="text-blue-400 font-bold">{formatKoreanCurrency(totalRepayment)}</span>
          </div>
          <div className="h-4 w-full bg-slate-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-blue-500 rounded-full relative" 
              style={{ width: `${getPercent(totalRepayment)}%` }}
            >
                <div className="absolute inset-0 bg-white/10 animate-pulse"></div>
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-1 text-right">
            변제율: {((totalRepayment / debtTotal) * 100).toFixed(1)}%
          </p>
        </div>

        {/* Liquidation Value */}
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="text-slate-400">청산가치 (재산)</span>
            <span className="text-emerald-400 font-bold">{formatKoreanCurrency(liquidationValue)}</span>
          </div>
          <div className="h-4 w-full bg-slate-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-emerald-600 rounded-full" 
              style={{ width: `${getPercent(liquidationValue)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-slate-800">
        <p className="text-xs text-slate-500 text-center">
          * 법원은 "청산가치 &lt; 총 변제금 &lt; 총 채무액" 순서를 권장합니다.
        </p>
      </div>
    </div>
  );
};

export default ComparisonChart;