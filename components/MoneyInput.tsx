
import React from 'react';
import { formatKoreanCurrency } from '../utils';

interface MoneyInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  value: number;
  onValueChange: (val: number) => void;
  label?: string;
  placeholder?: string;
  unit?: number; // Multiplier unit (e.g., 10000 for Man-won input)
}

const MoneyInput: React.FC<MoneyInputProps> = ({ value, onValueChange, label, className, unit = 1, placeholder, ...props }) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Remove commas and non-digits
    const raw = e.target.value.replace(/,/g, '');
    const num = Number(raw);
    if (!isNaN(num)) {
      onValueChange(num * unit);
    }
  };

  // Display value is divided by unit
  const displayValue = value > 0 ? (value / unit) : '';

  return (
    <div className={className}>
      {label && <label className="block text-sm font-medium text-slate-400 mb-1">{label}</label>}
      <div className="relative">
        <input
          {...props}
          type="text"
          value={displayValue ? Number(displayValue).toLocaleString('ko-KR') : ''}
          onChange={handleChange}
          placeholder={placeholder}
          className="w-full p-3 bg-slate-950 border border-slate-700 rounded-lg pr-12 text-right font-medium text-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all placeholder-slate-600"
        />
        <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
          <span className="text-slate-500 text-sm">{unit === 10000 ? '만원' : '원'}</span>
        </div>
      </div>
      {value > 0 && (
        <p className="text-xs text-blue-400 mt-1 text-right font-medium">
          {formatKoreanCurrency(value)}
        </p>
      )}
    </div>
  );
};

export default MoneyInput;
