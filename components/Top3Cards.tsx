
import React from 'react';
import { Top3Item } from '../types';
import { formatKoreanCurrency, getModeBadgeColor } from '../utils';
import { CheckCircle2, AlertTriangle, TrendingUp } from 'lucide-react';

interface Top3CardsProps {
  items: Top3Item[];
  preferredM?: number;
}

const Top3Cards: React.FC<Top3CardsProps> = ({ items, preferredM }) => {
  if (!items || items.length === 0) return null;

  const getIcon = (mode: string) => {
    if (mode.includes('연장')) return <TrendingUp className="w-4 h-4" />;
    if (mode.includes('감액')) return <AlertTriangle className="w-4 h-4" />;
    return <CheckCircle2 className="w-4 h-4" />;
  };

  const getDarkBadgeColor = (mode: string) => {
    if (mode.includes('연장')) return 'bg-indigo-900/50 text-indigo-300 border border-indigo-800';
    if (mode.includes('감액')) return 'bg-orange-900/50 text-orange-300 border border-orange-800';
    if (mode.includes('조율')) return 'bg-emerald-900/50 text-emerald-300 border border-emerald-800';
    if (mode.includes('불가')) return 'bg-red-900/50 text-red-300 border border-red-800';
    return 'bg-slate-800 text-slate-300 border border-slate-700';
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      {items.map((item, idx) => {
        const isPreferred = item.m === preferredM;
        const borderColor = isPreferred ? 'border-blue-500 ring-1 ring-blue-500/50' : 'border-slate-800';
        const bgColor = 'bg-slate-900';
        
        return (
          <div 
            key={idx} 
            className={`relative rounded-xl border ${borderColor} ${bgColor} shadow-lg p-6 flex flex-col transition-transform hover:-translate-y-1`}
          >
            {isPreferred && (
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-blue-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg shadow-blue-900/50">
                AI 추천 플랜
              </div>
            )}
            
            <div className="flex justify-between items-start mb-6">
              <div>
                <span className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-medium ${getDarkBadgeColor(item.mode)}`}>
                  {getIcon(item.mode)}
                  <span>{item.label || item.mode}</span>
                </span>
                <h3 className="mt-3 text-2xl font-bold text-white">
                  {formatKoreanCurrency(item.monthly)}<span className="text-sm font-normal text-slate-500">/월</span>
                </h3>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold text-blue-400">{item.m}개월</div>
                <div className="text-xs text-slate-500">변제기간</div>
              </div>
            </div>

            <div className="space-y-4 mt-auto">
              <div className="flex justify-between text-sm py-3 border-t border-dashed border-slate-800">
                <span className="text-slate-400">총 변제금</span>
                <span className="font-semibold text-slate-200">{formatKoreanCurrency(item.total)}</span>
              </div>
              
              <div className="flex justify-between text-sm py-3 border-t border-dashed border-slate-800">
                <span className="text-slate-400">생계비 감액률</span>
                <div className="text-right">
                  <span className={`font-medium ${item.needCutPct > 0.1 ? 'text-orange-400' : 'text-emerald-400'}`}>
                    {(item.needCutPct * 100).toFixed(1)}%
                  </span>
                  <span className="text-xs text-slate-600 ml-1">
                    ({item.limits || '한도내'})
                  </span>
                </div>
              </div>
            </div>

            {item.why && (
              <div className="mt-5 pt-3 bg-slate-950/50 border-t border-slate-800 -mx-6 -mb-6 px-6 pb-4 rounded-b-xl text-xs text-slate-400">
                <span className="text-blue-400 font-semibold mr-1">Selection:</span> {item.why}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default Top3Cards;