
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchCaseData } from '../services/api';
import { ComputeResponse, DebtItem } from '../types';
import { Printer, ArrowLeft, Loader2 } from 'lucide-react';

const DebtCertificateRequestPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<ComputeResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (!id) return;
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
  
  const allDebts: DebtItem[] = (data?.rawIntake as any)?.debts || [];
  const caseType = (data?.rawIntake as any)?.caseType || 'individual_rehab';

  return (
    <>
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #print-area, #print-area * {
            visibility: visible;
          }
          #print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            font-size: 10px; /* Adjust font size for print */
          }
          .no-print {
            display: none;
          }
        }
        .form-table {
          border-collapse: collapse;
          width: 100%;
          border: 1px solid black;
        }
        .form-table td, .form-table th {
          border: 1px solid black;
          padding: 6px;
          text-align: center;
          vertical-align: middle;
        }
        .form-table .label {
          background-color: #f2f2f2;
          font-weight: bold;
        }
      `}</style>
      
      <div className="no-print bg-slate-900 p-4 flex justify-between items-center sticky top-0 z-10 border-b border-slate-700">
        <h2 className="text-xl font-bold text-white">부채증명서 발급 신청서</h2>
        <div className="flex gap-4">
          <button onClick={() => navigate(`/case/${id}`)} className="flex items-center gap-2 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600">
            <ArrowLeft size={18}/> 돌아가기
          </button>
          <button onClick={handlePrint} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            <Printer size={18}/> 인쇄하기
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-96 text-slate-400">
          <Loader2 className="animate-spin mr-2" />
          데이터 로딩 중...
        </div>
      ) : data ? (
        <div id="print-area" className="bg-white text-black p-8 mx-auto max-w-4xl font-['Malgun_Gothic',_'sans-serif']">
            <h1 className="text-3xl font-bold text-center mb-2">서류대행 신청서</h1>
            <div className="flex justify-end items-center mb-4">
                <table className="form-table w-1/3 text-sm">
                    <tbody>
                        <tr>
                            <td className={`label ${caseType === 'individual_rehab' ? 'bg-yellow-200' : ''}`}>개인회생</td>
                            <td className={`label ${caseType === 'bankruptcy' ? 'bg-yellow-200' : ''}`}>개인파산</td>
                            <td className="label">기타</td>
                        </tr>
                        <tr>
                            <td className="h-6">{caseType === 'individual_rehab' && '✔'}</td>
                            <td>{caseType === 'bankruptcy' && '✔'}</td>
                            <td></td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <table className="form-table text-sm mb-4">
                <tbody>
                    <tr>
                        <td className="label w-[10%]">사무소</td>
                        <td className="w-[40%] text-left pl-4 font-bold">법률사무소 보광</td>
                        <td className="label w-[10%]">사건 담당자</td>
                        <td className="w-[15%]">손혜민</td>
                        <td className="label w-[10%]">결제 담당자</td>
                        <td className="w-[15%]">박재우(3팀)</td>
                    </tr>
                    <tr>
                        <td className="label">TEL</td>
                        <td>02-956-4246</td>
                        <td className="label">FAX</td>
                        <td>02-2179-8487</td>
                        <td className="label">직통 번호</td>
                        <td>010-2408-5522</td>
                        <td className="label">H P</td>
                        <td>010-7678-1590</td>
                    </tr>
                     <tr>
                        <td className="label">고객명</td>
                        <td className="font-bold">{data.client.name}</td>
                        <td className="label">고객 연락처</td>
                        <td>{(data.rawIntake as any)?.phoneNumber}</td>
                        <td colSpan={4} className="label bg-orange-100 p-1 text-xs text-left" rowSpan={2}>
                           <b>주의사항</b><br/>
                           * 은행, 카드사 개별부채 의뢰시 본사에서 추가로 교차확인 후 발급진행.<br/>
                           * 부채발급진행 시 <span className="text-red-600 font-bold">신용카드 및 은행계좌정지</span>됩니다. 이 점 고객님에게 고지부탁드립니다.<br/>
                           * 서류발급 시 본인통화가 필요할 수 있으니 고객님에게 안내 부탁드립니다.
                        </td>
                    </tr>
                </tbody>
            </table>

            <h2 className="font-bold text-center mb-2 p-2 border border-black">기본서류 발급신청 ( ✔ )</h2>
            
            <div className="grid grid-cols-2 gap-x-2 mb-2">
                <div>
                    <table className="form-table text-xs h-full">
                        <tbody>
                            <tr>
                                <td className="label w-1/4" rowSpan={2}>신용조회<br/>(나이스크레딧)</td>
                                <td className="text-left pl-2"><input type="checkbox"/> 신청</td>
                                <td className="label w-1/4" rowSpan={4}>국민<br/>건강<br/>보험</td>
                                <td className="text-left pl-2"><input type="checkbox"/> 전체내역발급</td>
                            </tr>
                            <tr><td className="text-left pl-2"><input type="checkbox"/> 발급 후 신청건 외<br/>&nbsp;&nbsp;&nbsp;채권사 추가발급진행</td></tr>
                            <tr>
                                <td className="label" rowSpan={2}>은행연합회<br/>(신용정보조회서)</td>
                                <td className="text-left pl-2"><input type="checkbox"/> 신청</td>
                                <td className="text-left pl-2"><input type="checkbox"/> 건강보험 미납(납부)내역서</td>
                            </tr>
                            <tr>
                                <td className="text-left pl-2"><input type="checkbox"/> 발급 후 신청건 외<br/>&nbsp;&nbsp;&nbsp;채권사 추가발급진행</td>
                                <td className="text-left pl-2"><input type="checkbox"/> 자격득실 확인서</td>
                            </tr>
                            <tr>
                                <td className="label" rowSpan={2}>생명(손해)<br/>보험협회</td>
                                <td className="text-left pl-2"><input type="checkbox"/> 신청</td>
                                <td className="label" rowSpan={4}>국민<br/>연금</td>
                                <td className="text-left pl-2"><input type="checkbox"/> 전체내역발급</td>
                            </tr>
                            <tr><td className="text-left pl-2"><input type="checkbox"/> 보험 예상해지<br/>&nbsp;&nbsp;&nbsp;환급금증명서 진행</td></tr>
                            <tr>
                                <td colSpan={2} className="h-6"></td>
                                <td className="text-left pl-2"><input type="checkbox"/> 가입자 가입증명서</td>
                            </tr>
                             <tr>
                                <td colSpan={2} className="h-6"></td>
                                <td className="text-left pl-2"><input type="checkbox"/> 연금산정가입내역확인서</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                 <div>
                    <table className="form-table text-xs h-full">
                        <tbody>
                             <tr>
                                <td className="label w-1/4" rowSpan={4}>국세<br/>(세무서)</td>
                                <td className="text-left pl-2"><input type="checkbox"/> 전체내역발급</td>
                                <td className="label w-1/4" rowSpan={4}>구청<br/>및<br/>동사무소</td>
                                <td className="text-left pl-2"><input type="checkbox"/> 지방세세목별과세증명 : 관할구역( )</td>
                            </tr>
                            <tr><td className="text-left pl-2"><input type="checkbox"/> 납세증명, 체납증명</td></tr>
                            <tr><td className="text-left pl-2"><input type="checkbox"/> 소득금액증명</td></tr>
                            <tr><td className="text-left pl-2"><input type="checkbox"/> 휴,폐업사실증명</td></tr>
                            <tr>
                                <td colSpan={2} className="h-6"></td>
                                <td className="text-left pl-2"><input type="checkbox"/> 주민등록 등초본 : 세대주( )</td>
                            </tr>
                            <tr>
                                <td colSpan={2} className="h-6"></td>
                                <td className="text-left pl-2"><input type="checkbox"/> 자동차등록원부 : 차량번호( )</td>
                            </tr>
                            <tr>
                                <td colSpan={2} className="h-6"></td>
                                <td className="text-left pl-2"><input type="checkbox"/> 지적전산자료조회결과서(토지소유현황)</td>
                            </tr>
                            <tr>
                                <td colSpan={2} className="h-6"></td>
                                <td className="text-left pl-2"><input type="checkbox"/> 기타: </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <table className="form-table text-sm">
                <thead>
                    <tr>
                        <th className="w-[5%]">번호</th>
                        <th className="w-[55%]">채 권 사</th>
                        <th className="w-[10%]">부채 증명</th>
                        <th className="w-[10%]">카드 거래</th>
                        <th className="w-[10%]">통장 거래</th>
                        <th className="w-[10%]">비 고 사 항</th>
                    </tr>
                </thead>
                <tbody>
                    {Array.from({ length: 18 }).map((_, index) => (
                        <tr key={index}>
                            <td className="h-8">{index + 1}</td>
                            <td className="text-left pl-4 font-bold">{allDebts[index]?.creditor || ''}</td>
                            <td></td>
                            <td></td>
                            <td></td>
                            <td></td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <div className="text-right text-xs mt-2 pr-2">
                THINK SOLUTION T. 02-6083-3000 F. 02-6280-7889
            </div>
        </div>
      ) : (
        <div className="text-center p-12 text-slate-400">데이터가 없습니다.</div>
      )}
    </>
  );
};

export default DebtCertificateRequestPage;
