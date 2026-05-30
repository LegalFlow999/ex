
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchCaseData } from '../services/api';
import { ComputeResponse } from '../types';
import { Loader2, ArrowLeft, Printer } from 'lucide-react';
import { formatKoreanCurrency, formatNumber } from '../utils';

const CourtFilingDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<ComputeResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const loadData = async () => {
      setLoading(true);
      try {
        const response = await fetchCaseData(id);
        setData(response);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-slate-950 text-white">
        <Loader2 className="animate-spin mr-2" /> 로딩 중...
      </div>
    );
  }

  if (!data || !data.rawIntake) {
    return (
      <div className="text-center p-8 text-slate-400">데이터를 찾을 수 없습니다.</div>
    );
  }

  const raw = data.rawIntake;
  const bestPlan = data.preferred || data.top3[0];

  return (
    <div className="min-h-screen bg-slate-100 p-8 text-slate-900">
      <style>{`
        @media print {
          @page { margin: 15mm; }
          body { background: white; -webkit-print-color-adjust: exact; }
          .no-print { display: none; }
          .print-container { box-shadow: none; border: none; width: 100%; max-width: none; margin: 0; padding: 0; }
        }
      `}</style>

      {/* Navigation Header (Hidden on Print) */}
      <div className="no-print max-w-5xl mx-auto flex justify-between items-center mb-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-600 hover:text-slate-900 font-bold bg-white px-4 py-2 rounded-lg shadow-sm border border-slate-300">
          <ArrowLeft size={18} /> 돌아가기
        </button>
        <button onClick={handlePrint} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-sm hover:bg-blue-700 font-bold">
          <Printer size={18} /> 인쇄하기
        </button>
      </div>

      {/* Main Document Content */}
      <div className="print-container max-w-5xl mx-auto bg-white p-10 rounded-xl shadow-lg border border-slate-200">
        <div className="border-b-2 border-slate-800 pb-4 mb-8 text-center">
          <h1 className="text-3xl font-extrabold tracking-tight">개인회생 신청서 작성 기초 자료</h1>
          <p className="text-slate-500 mt-2 text-sm">접수번호: {data.caseId} | 생성일: {new Date().toLocaleDateString()}</p>
        </div>

        {/* 1. Basic Info */}
        <section className="mb-8">
          <h2 className="text-lg font-bold border-b border-slate-400 mb-4 pb-1">1. 신청인 개요</h2>
          <div className="grid grid-cols-2 gap-x-8 gap-y-4 text-sm">
            <div className="flex"><span className="w-24 font-bold text-slate-600">성명</span> <span>{raw.clientName}</span></div>
            <div className="flex"><span className="w-24 font-bold text-slate-600">주민등록번호</span> <span>{raw.birthDate} - *******</span></div>
            <div className="flex col-span-2"><span className="w-24 font-bold text-slate-600">주소(거주지)</span> <span>{raw.residence}</span></div>
            <div className="flex col-span-2"><span className="w-24 font-bold text-slate-600">연락처</span> <span>{raw.phoneNumber}</span></div>
            <div className="flex"><span className="w-24 font-bold text-slate-600">관할법원</span> <span>{raw.selectedCourt}</span></div>
            <div className="flex"><span className="w-24 font-bold text-slate-600">신청유형</span> <span>{raw.caseType === 'individual_rehab' ? '개인회생' : '기타'}</span></div>
          </div>
        </section>

        {/* 2. Family & Living */}
        <section className="mb-8">
          <h2 className="text-lg font-bold border-b border-slate-400 mb-4 pb-1">2. 가족 및 생계 현황</h2>
          <table className="w-full text-sm border-collapse border border-slate-300">
            <tbody>
              <tr>
                <td className="border border-slate-300 bg-slate-50 p-2 font-bold w-1/4">부양가족 수</td>
                <td className="border border-slate-300 p-2">{data.client.dependents}명 (본인 제외)</td>
                <td className="border border-slate-300 bg-slate-50 p-2 font-bold w-1/4">거주 형태</td>
                <td className="border border-slate-300 p-2">{raw.monthlyRent > 0 ? `월세 (월 ${formatNumber(raw.monthlyRent/10000)}만원)` : '자가/전세/무상'}</td>
              </tr>
              <tr>
                <td className="border border-slate-300 bg-slate-50 p-2 font-bold">인정 생계비</td>
                <td className="border border-slate-300 p-2">{formatKoreanCurrency(data.base.living)} (주거비 포함)</td>
                <td className="border border-slate-300 bg-slate-50 p-2 font-bold">추가 공제</td>
                <td className="border border-slate-300 p-2">
                    교육비: {formatNumber(raw.extraLivingCost.education)}원 / 
                    의료비: {formatNumber(raw.extraLivingCost.medical)}원
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* 3. Assets */}
        <section className="mb-8">
          <h2 className="text-lg font-bold border-b border-slate-400 mb-4 pb-1">3. 재산 목록 (청산가치)</h2>
          <table className="w-full text-sm border border-slate-300">
            <thead className="bg-slate-100">
              <tr>
                <th className="border border-slate-300 p-2">구분</th>
                <th className="border border-slate-300 p-2">상세내용</th>
                <th className="border border-slate-300 p-2 text-right">시세/환급금</th>
                <th className="border border-slate-300 p-2 text-right">대출잔액</th>
                <th className="border border-slate-300 p-2 text-center">비고</th>
              </tr>
            </thead>
            <tbody>
              {raw.assets.map((asset, idx) => (
                <tr key={idx}>
                  <td className="border border-slate-300 p-2">{asset.type}</td>
                  <td className="border border-slate-300 p-2">{asset.description}</td>
                  <td className="border border-slate-300 p-2 text-right">{formatNumber(asset.marketValue)}</td>
                  <td className="border border-slate-300 p-2 text-right">{formatNumber(asset.loanBalance)}</td>
                  <td className="border border-slate-300 p-2 text-center text-xs">
                    {asset.isExempt ? '면제재산' : ''} {asset.owner === 'spouse' ? '(배우자)' : ''}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-bold">
                <td colSpan={2} className="border border-slate-300 p-2 text-center">총 청산가치 평가액</td>
                <td colSpan={3} className="border border-slate-300 p-2 text-right text-blue-600">{formatKoreanCurrency(data.base.liq)}</td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* 4. Debts */}
        <section className="mb-8">
          <h2 className="text-lg font-bold border-b border-slate-400 mb-4 pb-1">4. 채권자 목록</h2>
          <table className="w-full text-sm border border-slate-300">
            <thead className="bg-slate-100">
              <tr>
                <th className="border border-slate-300 p-2 w-12">No</th>
                <th className="border border-slate-300 p-2">채권자명</th>
                <th className="border border-slate-300 p-2">종류</th>
                <th className="border border-slate-300 p-2 text-right">원금 잔액</th>
                <th className="border border-slate-300 p-2 text-center">특이사항</th>
              </tr>
            </thead>
            <tbody>
              {raw.debts.map((debt, idx) => (
                <tr key={idx}>
                  <td className="border border-slate-300 p-2 text-center">{idx + 1}</td>
                  <td className="border border-slate-300 p-2 font-medium">{debt.creditor}</td>
                  <td className="border border-slate-300 p-2 text-center">
                    {debt.type === 'secured' ? '담보' : debt.type === 'tax' ? '조세' : '신용'}
                  </td>
                  <td className="border border-slate-300 p-2 text-right">{formatNumber(debt.principal)}</td>
                  <td className="border border-slate-300 p-2 text-center text-xs text-red-500">
                    {debt.isGamblingOrLuxury ? '도박/사행성' : ''}
                    {debt.isRecent ? ' 최근대출' : ''}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-bold">
                <td colSpan={3} className="border border-slate-300 p-2 text-center">총 채무액</td>
                <td colSpan={2} className="border border-slate-300 p-2 text-right text-red-600">{formatKoreanCurrency(data.base.debtTotal)}</td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* 5. Income & Plan */}
        <section>
          <h2 className="text-lg font-bold border-b border-slate-400 mb-4 pb-1">5. 소득 및 변제계획(안)</h2>
          <div className="grid grid-cols-2 gap-4">
             <div className="bg-slate-50 p-4 rounded border border-slate-200">
                <h3 className="font-bold text-sm text-slate-700 mb-2">소득 산정</h3>
                <div className="flex justify-between text-sm mb-1">
                    <span>월 평균 소득</span>
                    <span className="font-medium">{formatKoreanCurrency(data.client.monthlyIncome)}</span>
                </div>
                <div className="flex justify-between text-sm mb-1">
                    <span>(-) 인정 생계비</span>
                    <span className="font-medium text-red-500">-{formatKoreanCurrency(data.base.living)}</span>
                </div>
                <div className="border-t border-slate-300 my-2"></div>
                <div className="flex justify-between text-sm font-bold">
                    <span>(=) 월 가용소득</span>
                    <span className="text-blue-600">{formatKoreanCurrency(data.base.disposable)}</span>
                </div>
             </div>
             
             <div className="bg-blue-50 p-4 rounded border border-blue-200">
                <h3 className="font-bold text-sm text-blue-800 mb-2">최종 제안 ({bestPlan.m}개월)</h3>
                <div className="flex justify-between text-sm mb-1">
                    <span>월 변제예정액</span>
                    <span className="font-bold text-lg">{formatKoreanCurrency(bestPlan.monthly)}</span>
                </div>
                <div className="flex justify-between text-sm mb-1">
                    <span>총 변제예정액</span>
                    <span>{formatKoreanCurrency(bestPlan.total)}</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span>변제율</span>
                    <span>{((bestPlan.total / data.base.debtTotal) * 100).toFixed(1)}%</span>
                </div>
             </div>
          </div>
        </section>
        
        <div className="mt-12 pt-8 border-t-2 border-slate-800 text-center">
            <p className="text-slate-600 font-bold mb-4">위와 같이 개인회생 신청을 위한 기초 자료를 제출합니다.</p>
            <div className="flex justify-end gap-12 mt-8 px-12">
                <div>작성일자 : {new Date().toLocaleDateString()}</div>
                <div>담당자 : ________________ (인)</div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default CourtFilingDetail;
