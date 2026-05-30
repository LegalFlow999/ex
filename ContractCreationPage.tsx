
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  User, CreditCard, FileText, Pen, Eye, ArrowLeft, PlusCircle, Trash2, Save, Calculator, CalendarClock, RefreshCw, Paperclip
} from 'lucide-react';
import { fetchCaseData, createContract } from '../services/api';
import { ComputeResponse, Contract, ContractClause, ContractFeeItem, FeeItemType, SuccessFeeCondition, ContractAttachment } from '../types';
import MoneyInput from '../components/MoneyInput';
import { formatNumber } from '../utils';
import { DEFAULT_CONTRACT_CLAUSES } from '../constants';

const ContractCreationPage: React.FC = () => {
  const { id: caseId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [caseData, setCaseData] = useState<ComputeResponse | null>(null);
  const [contract, setContract] = useState<Partial<Contract> | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(2); // Start at tab 2 for fee management focus

  // Constants for calculation
  const STAMP_FEE = 30000; // 개인회생 인지대
  const SERVICE_FEE_UNIT = 5200; // 1회 송달료
  const BASE_SERVICE_COUNT = 10; // 기본 송달 횟수

  // Schedule Generator State
  const [genRetainer, setGenRetainer] = useState(0);
  const [genRetainerDate, setGenRetainerDate] = useState(new Date().toISOString().split('T')[0]);
  const [genInstallments, setGenInstallments] = useState(3);
  const [genStartDate, setGenStartDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    if (!caseId) return;
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await fetchCaseData(caseId);
        setCaseData(data);
        const initialFee = (data.rawIntake as any)?.feeTotal || 2200000;
        
        setContract({
          caseId,
          status: 'draft',
          clientInfo: {
            name: data.client.name,
            phone: (data.rawIntake as any)?.phoneNumber || '',
            residentId: '',
            email: '',
            address: data.client.residence,
          },
          fees: {
            totalAttorneyFee: initialFee,
            creditorCount: (data.rawIntake as any)?.debts.length || 0,
            serviceFee: 0, 
            stampFee: STAMP_FEE,
            certFee: 4000,
            civilDeposit: 0,
            otherCosts: 0,
            schedule: [],
            successFee: {
              condition: 'commencement',
              amount: 0,
            },
            attorneyAccount: { bank: '', accountNumber: '', holder: '' },
            serviceFeeAccount: { bank: '', accountNumber: '', holder: '' },
          },
          clauses: DEFAULT_CONTRACT_CLAUSES,
          attachments: [],
          contractDate: new Date().toISOString().split('T')[0],
          attorneyName: "김리걸",
          handlerName: "이플로",
        });
        
        // Init generator defaults
        setGenRetainer(500000); // Default retainer
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [caseId]);
  
  useEffect(() => {
      if (contract && contract.fees) {
          const count = contract.fees.creditorCount || 0;
          const calculatedServiceFee = (BASE_SERVICE_COUNT + (count * 8)) * SERVICE_FEE_UNIT;
          if (contract.fees.serviceFee === 0 || contract.fees.serviceFee !== calculatedServiceFee) {
               updateFees('serviceFee', calculatedServiceFee);
          }
      }
  }, [contract?.fees?.creditorCount]);

  const handleSave = async () => {
    if (!contract) return;
    await createContract(contract as Contract);
    alert('계약서가 저장되었습니다.');
    navigate(`/case/${caseId}`);
  };

  const updateClientInfo = (field: string, value: string) => {
    if (!contract) return;
    setContract({
      ...contract,
      clientInfo: { ...contract.clientInfo!, [field]: value },
    });
  };

  const updateFees = (field: string, value: any) => {
    if (!contract) return;
    setContract(prev => {
        if (!prev || !prev.fees) return prev;
        return { ...prev, fees: { ...prev.fees, [field]: value } };
    });
  };

  const generateSchedule = () => {
      if (!contract?.fees) return;
      const total = contract.fees.totalAttorneyFee;
      const remaining = Math.max(0, total - genRetainer);
      
      const newSchedule: ContractFeeItem[] = [];
      
      // 1. Retainer
      if (genRetainer > 0) {
          newSchedule.push({
              id: `fee-retainer-${Date.now()}`,
              type: 'retainer',
              date: genRetainerDate,
              amount: genRetainer
          });
      }
      
      // 2. Installments
      if (genInstallments > 0 && remaining > 0) {
          const monthlyAmount = Math.floor(remaining / genInstallments / 1000) * 1000; // Round down to 1000 won
          let currentSum = 0;
          
          for (let i = 0; i < genInstallments; i++) {
              const date = new Date(genStartDate);
              date.setMonth(date.getMonth() + i);
              
              // Last installment adjusts for rounding
              const amount = (i === genInstallments - 1) ? (remaining - currentSum) : monthlyAmount;
              currentSum += amount;
              
              newSchedule.push({
                  id: `fee-inst-${i}-${Date.now()}`,
                  type: 'installment',
                  date: date.toISOString().split('T')[0],
                  amount: amount
              });
          }
      }
      
      updateFees('schedule', newSchedule);
  };

  const addFeeItem = (type: FeeItemType) => {
    if (!contract || !contract.fees) return;
    const newItem: ContractFeeItem = {
      id: `fee-${Date.now()}`,
      type,
      date: new Date().toISOString().split('T')[0],
      amount: 0,
    };
    updateFees('schedule', [...contract.fees.schedule, newItem]);
  };
  
  const removeFeeItem = (id: string) => {
    if (!contract || !contract.fees) return;
    updateFees('schedule', contract.fees.schedule.filter(item => item.id !== id));
  };
  
  const updateFeeItem = (id: string, field: keyof ContractFeeItem, value: any) => {
     if (!contract || !contract.fees) return;
     const newSchedule = contract.fees.schedule.map(item =>
        item.id === id ? { ...item, [field]: value } : item
     );
     updateFees('schedule', newSchedule);
  };
  
  const updateClause = (id: string, content: string) => {
    if (!contract || !contract.clauses) return;
    const newClauses = contract.clauses.map(c => c.id === id ? {...c, content} : c);
    setContract({...contract, clauses: newClauses});
  };

  const addClause = () => {
     if (!contract || !contract.clauses) return;
     const newClause: ContractClause = { id: `c-${Date.now()}`, content: '' };
     setContract({...contract, clauses: [...contract.clauses, newClause]});
  };

  const removeClause = (id: string) => {
    if (!contract || !contract.clauses) return;
    setContract({...contract, clauses: contract.clauses.filter(c => c.id !== id)});
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || !contract) return;
    const file = e.target.files[0];
    
    const newAttachment: ContractAttachment = {
        id: `file-${Date.now()}`,
        name: file.name,
        url: URL.createObjectURL(file), // Using blob URL for mock display
        uploadedAt: new Date().toISOString(),
    };

    setContract(prev => {
        if (!prev) return prev;
        return {
            ...prev,
            attachments: [...(prev.attachments || []), newAttachment]
        }
    });

    e.target.value = ''; 
  };

  const handleDeleteAttachment = (id: string) => {
      if (!contract) return;
      setContract(prev => {
          if (!prev || !prev.attachments) return prev;
          return {
              ...prev,
              attachments: prev.attachments.filter(att => att.id !== id)
          }
      });
  };
  

  const tabs = [
    { id: 1, label: '위임인 인적사항', icon: User },
    { id: 2, label: '수임료 및 스케줄', icon: CreditCard },
    { id: 3, label: '첨부 서류', icon: Paperclip },
    { id: 4, label: '약관안내', icon: FileText },
    { id: 5, label: '계약자 서명', icon: Pen },
    { id: 6, label: '계약서 출력', icon: Eye },
  ];
  
  const inputClass = "w-full p-2 bg-slate-950 border border-slate-700 rounded text-slate-200 focus:ring-1 focus:ring-blue-500 outline-none";
  const labelClass = "block text-sm font-medium text-slate-400 mb-1";


  if (loading || !contract) return <div>Loading...</div>;

  return (
    <div className="max-w-6xl mx-auto pb-20">
        <div className="flex items-center gap-4 mb-8">
            <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-800 rounded-full"><ArrowLeft/></button>
            <h1 className="text-3xl font-bold text-white">전자 계약서 작성</h1>
        </div>
        
        <div className="flex flex-col md:flex-row gap-8">
            <div className="w-full md:w-1/4">
                <div className="space-y-2 sticky top-8">
                    {tabs.map(tab => (
                        <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                            className={`w-full flex items-center gap-3 p-4 rounded-lg text-left transition-all ${activeTab === tab.id ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 text-slate-300'}`}>
                            <tab.icon size={20} />
                            <span className="font-bold">{tab.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="w-full md:w-3/4 bg-slate-900 border border-slate-800 rounded-xl p-8">
                {activeTab === 1 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div><label className={labelClass}>이름</label><input type="text" className={inputClass} value={contract.clientInfo?.name} onChange={e => updateClientInfo('name', e.target.value)} /></div>
                        <div><label className={labelClass}>연락처</label><input type="text" className={inputClass} value={contract.clientInfo?.phone} onChange={e => updateClientInfo('phone', e.target.value)} /></div>
                        <div><label className={labelClass}>주민등록번호</label><input type="text" className={inputClass} value={contract.clientInfo?.residentId} onChange={e => updateClientInfo('residentId', e.target.value)} /></div>
                        <div><label className={labelClass}>이메일</label><input type="email" className={inputClass} value={contract.clientInfo?.email} onChange={e => updateClientInfo('email', e.target.value)} /></div>
                        <div className="md:col-span-2"><label className={labelClass}>주소</label><input type="text" className={inputClass} value={contract.clientInfo?.address} onChange={e => updateClientInfo('address', e.target.value)} /></div>
                    </div>
                )}
                
                {activeTab === 2 && contract.fees && (
                    <div className="space-y-8">
                        {/* Court Fees Calculation */}
                        <div className="bg-slate-800/30 p-5 rounded-xl border border-slate-700">
                            <h3 className="font-bold text-white flex items-center gap-2 mb-4"><Calculator size={18} className="text-blue-400"/> 법원 비용 산출 (자동)</h3>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                               <div><label className={labelClass}>채권자 수</label><input type="number" className={inputClass} value={contract.fees.creditorCount} onChange={e => updateFees('creditorCount', Number(e.target.value))} /></div>
                               <div><label className={labelClass}>송달료 (자동)</label><MoneyInput value={contract.fees.serviceFee} onValueChange={v => updateFees('serviceFee', v)} className="text-blue-300" /></div>
                               <div><label className={labelClass}>인지대</label><MoneyInput value={contract.fees.stampFee} onValueChange={v => updateFees('stampFee', v)} /></div>
                               <div><label className={labelClass}>기타 실비</label><MoneyInput value={contract.fees.otherCosts} onValueChange={v => updateFees('otherCosts', v)} /></div>
                            </div>
                        </div>

                        {/* Attorney Fees & Schedule Generation */}
                        <div className="bg-slate-800/30 p-5 rounded-xl border border-slate-700">
                             <h3 className="font-bold text-white flex items-center gap-2 mb-4"><CalendarClock size={18} className="text-orange-400"/> 수임료 납부 스케줄 설정</h3>
                             
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                                <div><label className={labelClass}>총 수임료 (VAT 별도)</label><MoneyInput value={contract.fees.totalAttorneyFee} onValueChange={v => updateFees('totalAttorneyFee', v)} className="text-xl font-bold" /></div>
                                <div><label className={labelClass}>부대비용 (송달료 등) 포함 총액</label><div className="text-2xl font-bold text-emerald-400 mt-2">{formatNumber(contract.fees.totalAttorneyFee + contract.fees.serviceFee + contract.fees.stampFee + contract.fees.otherCosts)}원</div></div>
                             </div>

                             {/* Generator Box */}
                             <div className="bg-slate-900 p-4 rounded-lg border border-slate-600 mb-6">
                                <div className="flex justify-between items-center mb-4">
                                    <h4 className="text-sm font-bold text-slate-300">스케줄 자동 생성기</h4>
                                    <button onClick={generateSchedule} className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded hover:bg-indigo-700 flex items-center gap-1">
                                        <RefreshCw size={12}/> 스케줄 적용
                                    </button>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <div><label className="text-xs text-slate-500 mb-1 block">1. 착수금(계약금)</label><MoneyInput value={genRetainer} onValueChange={setGenRetainer} /></div>
                                    <div><label className="text-xs text-slate-500 mb-1 block">착수금 납부일</label><input type="date" className={inputClass} value={genRetainerDate} onChange={e => setGenRetainerDate(e.target.value)} /></div>
                                    <div><label className="text-xs text-slate-500 mb-1 block">2. 잔금 분할 횟수</label><select className={inputClass} value={genInstallments} onChange={e => setGenInstallments(Number(e.target.value))}>{[1,2,3,4,5,6,7,8,9,10,12].map(n => <option key={n} value={n}>{n}개월</option>)}</select></div>
                                    <div><label className="text-xs text-slate-500 mb-1 block">1회차 납부 시작일</label><input type="date" className={inputClass} value={genStartDate} onChange={e => setGenStartDate(e.target.value)} /></div>
                                </div>
                                <div className="mt-2 text-xs text-slate-500 text-right">
                                    * 예상 월 납부액: {formatNumber(Math.floor(Math.max(0, contract.fees.totalAttorneyFee - genRetainer) / genInstallments))}원
                                </div>
                             </div>

                             {/* Schedule List */}
                             <div className="space-y-2">
                                <div className="flex justify-between items-center mb-2">
                                    <h4 className="font-bold text-sm text-slate-400">상세 납부 목록</h4>
                                    <div className="flex gap-2">
                                        <button onClick={() => addFeeItem('retainer')} className="text-xs bg-slate-700 px-2 py-1 rounded hover:bg-slate-600">+ 착수금</button>
                                        <button onClick={() => addFeeItem('installment')} className="text-xs bg-slate-700 px-2 py-1 rounded hover:bg-slate-600">+ 분할납부</button>
                                        <button onClick={() => addFeeItem('service')} className="text-xs bg-slate-700 px-2 py-1 rounded hover:bg-slate-600">+ 법원비용</button>
                                    </div>
                                </div>
                                {contract.fees.schedule.length === 0 ? (
                                    <div className="text-center py-6 text-slate-500 bg-slate-900/50 rounded-lg border border-dashed border-slate-700">생성된 스케줄이 없습니다.</div>
                                ) : (
                                    contract.fees.schedule.map((item, idx) => (
                                        <div key={item.id} className="flex items-center gap-2 bg-slate-900 p-2 rounded border border-slate-700">
                                            <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-xs text-slate-400">{idx + 1}</div>
                                            <select 
                                                className="bg-transparent text-sm text-slate-300 outline-none w-24"
                                                value={item.type}
                                                onChange={e => updateFeeItem(item.id, 'type', e.target.value)}
                                            >
                                                <option value="retainer">착수금</option>
                                                <option value="installment">분할납부</option>
                                                <option value="service">법원비용</option>
                                                <option value="success">성공보수</option>
                                            </select>
                                            <input type="date" className="bg-transparent text-sm text-white outline-none border-b border-slate-700 focus:border-blue-500 w-32" value={item.date} onChange={e => updateFeeItem(item.id, 'date', e.target.value)} />
                                            <div className="flex-1">
                                                <MoneyInput value={item.amount} onValueChange={v => updateFeeItem(item.id, 'amount', v)} className="text-right" placeholder="금액" />
                                            </div>
                                            <button onClick={() => removeFeeItem(item.id)} className="p-1 text-slate-500 hover:text-red-500"><Trash2 size={16}/></button>
                                        </div>
                                    ))
                                )}
                             </div>
                             
                             <div className="mt-4 pt-4 border-t border-slate-700 flex justify-between items-center font-bold">
                                 <span>스케줄 합계</span>
                                 <span className={contract.fees.schedule.reduce((s, i) => s + i.amount, 0) === contract.fees.totalAttorneyFee ? "text-emerald-400" : "text-orange-400"}>
                                     {formatNumber(contract.fees.schedule.reduce((s, i) => s + i.amount, 0))}원 
                                     {contract.fees.schedule.reduce((s, i) => s + i.amount, 0) !== contract.fees.totalAttorneyFee && " (총 수임료와 불일치)"}
                                 </span>
                             </div>
                        </div>
                    </div>
                )}
                
                {activeTab === 3 && (
                    <div className="space-y-6">
                        <h3 className="font-bold text-lg text-white flex items-center gap-2">
                            <Paperclip size={18} className="text-blue-400"/> 첨부 서류 관리
                        </h3>
                        
                        <div className="p-6 bg-slate-950/50 border-2 border-dashed border-slate-700 rounded-xl text-center">
                            <input type="file" id="file-upload" className="hidden" onChange={handleFileUpload} />
                            <label htmlFor="file-upload" className="cursor-pointer text-blue-400 font-bold hover:underline">
                                파일을 선택하거나
                            </label>
                            <p className="text-slate-500 text-sm mt-1">여기에 드래그 앤 드롭하세요.</p>
                            <p className="text-xs text-slate-600 mt-2">PDF, DOCX, JPG, PNG 등</p>
                        </div>

                        <div className="space-y-3">
                            <h4 className="font-bold text-sm text-slate-400">업로드된 파일 목록</h4>
                            {(contract.attachments || []).length === 0 ? (
                                <p className="text-sm text-slate-500 text-center py-4">첨부된 서류가 없습니다.</p>
                            ) : (
                                (contract.attachments || []).map(att => (
                                    <div key={att.id} className="flex items-center justify-between bg-slate-950 p-3 rounded-lg border border-slate-700">
                                        <div className="flex items-center gap-3">
                                            <FileText size={16} className="text-slate-500" />
                                            <span className="text-sm text-slate-200">{att.name}</span>
                                        </div>
                                        <button onClick={() => handleDeleteAttachment(att.id)} className="p-1 text-slate-500 hover:text-red-500">
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 4 && (
                    <div className="space-y-4">
                        {contract.clauses?.map((clause, index) => (
                             <div key={clause.id} className="flex gap-2 items-start">
                                <span className="pt-2 text-sm font-bold text-slate-500">{index + 1}.</span>
                                <textarea value={clause.content} onChange={(e) => updateClause(clause.id, e.target.value)} className={`${inputClass} h-20`}></textarea>
                                <button onClick={() => removeClause(clause.id)} className="p-2 text-red-500"><Trash2 size={16} /></button>
                             </div>
                        ))}
                        <button onClick={addClause} className="text-blue-400 text-sm flex items-center gap-1"><PlusCircle size={14}/> 조항 추가</button>
                    </div>
                )}

                {activeTab === 5 && (
                    <div className="space-y-4">
                        <div><label className={labelClass}>계약일자</label><input type="date" className={inputClass} value={contract.contractDate} onChange={e => setContract({...contract, contractDate: e.target.value})} /></div>
                        <p className="text-slate-400 text-sm">서명은 미리보기에서 확인 가능합니다.</p>
                    </div>
                )}

                 {activeTab === 6 && (
                    <div>
                        <h2 className="text-2xl font-bold mb-4">계약서 미리보기</h2>
                        <div className="bg-white text-black p-8 rounded-lg min-h-[50rem] text-sm shadow-inner">
                            <h1 className="text-center font-bold text-2xl mb-8 underline">개인회생/파산 사건 위임 계약서</h1>
                            
                            <div className="mb-6">
                                <p><strong>위임인 (갑):</strong> {contract.clientInfo?.name} (연락처: {contract.clientInfo?.phone})</p>
                                <p><strong>수임인 (을):</strong> 법무법인 {contract.attorneyName}</p>
                            </div>
                            
                            <p className="mb-4">위임인(이하 '갑')과 수임인(이하 '을')은 다음과 같이 위임계약을 체결한다.</p>
                            
                            <h3 className="font-bold mt-6 mb-2 text-lg">제 1 조 (수임료 및 비용)</h3>
                            <table className="w-full border-collapse border border-black mb-4 text-sm">
                                <tbody>
                                    <tr>
                                        <td className="border border-black p-2 bg-gray-100 font-bold">총 수임료</td>
                                        <td className="border border-black p-2 text-right">{formatNumber(contract.fees?.totalAttorneyFee || 0)}원</td>
                                    </tr>
                                    <tr>
                                        <td className="border border-black p-2 bg-gray-100 font-bold">예상 법원비용</td>
                                        <td className="border border-black p-2 text-right">{formatNumber((contract.fees?.serviceFee||0) + (contract.fees?.stampFee||0) + (contract.fees?.otherCosts||0))}원</td>
                                    </tr>
                                </tbody>
                            </table>
                            
                            <h3 className="font-bold mt-6 mb-2 text-lg">제 2 조 (납부 스케줄)</h3>
                            <table className="w-full border-collapse border border-black mb-4 text-sm">
                                <thead className="bg-gray-100">
                                    <tr>
                                        <th className="border border-black p-2">회차</th>
                                        <th className="border border-black p-2">구분</th>
                                        <th className="border border-black p-2">납부기일</th>
                                        <th className="border border-black p-2">금액</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {contract.fees?.schedule.map((item, i) => (
                                        <tr key={i}>
                                            <td className="border border-black p-2 text-center">{i + 1}</td>
                                            <td className="border border-black p-2 text-center">{item.type === 'retainer' ? '착수금' : item.type === 'installment' ? '분할금' : '기타'}</td>
                                            <td className="border border-black p-2 text-center">{item.date}</td>
                                            <td className="border border-black p-2 text-right">{formatNumber(item.amount)}원</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            
                            <h3 className="font-bold mt-6 mb-2 text-lg">첨부 서류 목록</h3>
                            {contract.attachments && contract.attachments.length > 0 ? (
                                <ul className="list-disc list-inside mb-4">
                                    {contract.attachments.map(att => <li key={att.id}>{att.name}</li>)}
                                </ul>
                            ) : (
                                <p className="mb-4">첨부된 서류가 없습니다.</p>
                            )}

                            <div className="mt-12 text-center">
                                <p className="mb-8">작성일: {contract.contractDate}</p>
                                <div className="flex justify-around">
                                    <div>위임인: {contract.clientInfo?.name} (인)</div>
                                    <div>수임인: {contract.attorneyName} (인)</div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <div className="mt-8 border-t border-slate-700 pt-6 flex justify-end">
                    <button onClick={handleSave} className="px-6 py-3 bg-blue-600 text-white font-bold rounded-lg flex items-center gap-2 hover:bg-blue-700 shadow-lg transition-all">
                        <Save size={18} /> 저장 및 완료
                    </button>
                </div>
            </div>
        </div>
    </div>
  );
};

export default ContractCreationPage;
