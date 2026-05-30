
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useChatCalculator, ChatUserInput } from '../hooks/useChatCalculator';
import { formatKoreanCurrency, formatNumber } from '../utils';
import { createLead } from '../services/api';
import { Send, User, ChevronRight, RefreshCw, ShieldCheck, MessageCircle, MapPin, CheckCircle2, ArrowLeft } from 'lucide-react';

interface Message {
  id: string;
  sender: 'bot' | 'user';
  text: string | React.ReactNode;
  type?: 'text' | 'options' | 'input' | 'result';
  options?: { label: string; value: any }[];
  inputType?: 'text' | 'number' | 'tel';
}

const ChatBotPage: React.FC = () => {
  const navigate = useNavigate();
  const { inputs, updateInput, calculation } = useChatCalculator();
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Initial Greeting
  useEffect(() => {
    addBotMessage("안녕하세요! AI 법률비서 '로이'입니다. 👋\n복잡한 빚 문제, 제가 2025년 최신 법원 기준으로 딱 3분 만에 진단해 드릴게요.");
    setTimeout(() => {
        addBotMessage("먼저, 정확한 관할 법원 확인을 위해 현재 **사시는 지역(시/군/구)**이 어디신가요?", 'input');
    }, 800);
  }, []);

  const addBotMessage = (text: string | React.ReactNode, type: Message['type'] = 'text', options?: Message['options']) => {
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      setMessages(prev => [...prev, {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text,
        type,
        options
      }]);
    }, 600 + (Math.random() * 400)); // Natural delay
  };

  const addUserMessage = (text: string) => {
    setMessages(prev => [...prev, {
      id: `user-${Date.now()}`,
      sender: 'user',
      text
    }]);
  };

  const handleNextStep = async (value: any, displayText?: string) => {
    // 1. Update State
    switch (currentStep) {
        case 0: // Region
            updateInput('region', value);
            addBotMessage("감사합니다. 다음으로 **태어난 연도** 4자리를 알려주세요. (예: 1985)", 'input');
            break;
        case 1: // BirthYear
            updateInput('birthYear', value);
            addBotMessage("현재 하시는 일은 어떤 형태인가요?", 'options', [
                { label: '직장인 (4대보험 가입)', value: 'worker' },
                { label: '프리랜서/아르바이트', value: 'freelancer' },
                { label: '개인사업자', value: 'business' },
                { label: '현재 소득 없음', value: 'unemployed' }
            ]);
            break;
        case 2: // JobType
            updateInput('jobType', value);
            addBotMessage("세금 등을 떼고 통장에 실제 들어오는 **월 평균 소득**은 대략 얼마인가요? (만원 단위)", 'input');
            break;
        case 3: // Income
            const income = Number(value.replace(/[^0-9]/g, '')) * 10000;
            updateInput('monthlyIncome', income);
            addBotMessage("주민등록상 함께 거주하며 부양하는 가족(미성년 자녀, 고령의 부모님 등)은 몇 명인가요?", 'options', [
                { label: '없음 (1인 가구)', value: 0 },
                { label: '1명', value: 1 },
                { label: '2명', value: 2 },
                { label: '3명 이상', value: 3 }
            ]);
            break;
        case 4: // Family
            updateInput('familyCount', value + 1); // 본인 포함
            addBotMessage("본인 명의의 재산(집 보증금, 차량, 해약환급금 등)은 총 얼마 정도 되나요? (대출금 제외 순수 가치)", 'input');
            break;
        case 5: // Assets
            const asset = Number(value.replace(/[^0-9]/g, '')) * 10000;
            updateInput('assets', asset);
            // 배우자 질문 분기
            addBotMessage("혹시 결혼 하셨다면, 배우자분의 재산은 어느 정도인가요? (미혼이시면 0 입력)", 'input');
            break;
        case 6: // Spouse Assets
            const sAsset = Number(value.replace(/[^0-9]/g, '')) * 10000;
            updateInput('spouseAssets', sAsset);
            addBotMessage("이제 마지막 계산 단계입니다! 갚아야 할 **총 빚(원금+이자)**은 얼마인가요?", 'input');
            break;
        case 7: // Total Debt
            const debt = Number(value.replace(/[^0-9]/g, '')) * 10000;
            updateInput('totalDebt', debt);
            addBotMessage("채무가 발생하게 된 주된 원인이 무엇인가요? (비공개로 안전하게 처리됩니다)", 'options', [
                { label: '생활비 및 생계 유지', value: 'general' },
                { label: '주식/코인 투자 손실', value: 'investment' },
                { label: '사기 피해/보증', value: 'general' },
                { label: '도박/게임 등', value: 'gambling' }
            ]);
            break;
        case 8: // Debt Reason (Risk Check)
            updateInput('debtType', value);
            addBotMessage("최근 1년 이내에 발생한 대출이 전체의 절반을 넘나요?", 'options', [
                { label: '아니오 (오래된 채무)', value: false },
                { label: '네, 최근 대출이 많습니다', value: true }
            ]);
            break;
        case 9: // Recent Loan
            updateInput('isRecentLoan', value);
            // Result Preview & Contact Collection
            addBotMessage(
                <div className="space-y-2">
                    <p>분석이 완료되었습니다! 🎉</p>
                    <p>000님의 예상 탕감율을 계산했습니다.<br/>상세 리포트를 지금 바로 확인하시겠습니까?</p>
                </div>
            , 'options', [
                { label: '결과 리포트 확인하기', value: 'show_result' }
            ]);
            break;
        case 10: // Name Input
            addBotMessage("리포트의 정확한 안내를 위해 **성함**을 입력해주세요.", 'input');
            break;
        case 11: // Name Saved -> Phone Input
            updateInput('name', value);
            addBotMessage("마지막으로 **연락처**를 남겨주시면, 담당 변호사가 1차 검토 후 24시간 내에 연락드립니다.", 'input');
            break;
        case 12: // Phone Saved -> Show Result & Save DB
            updateInput('phone', value);
            await submitLead(value); // Save to DB
            addBotMessage("잠시만 기다려주세요... 법원 데이터를 대조 중입니다.", 'text');
            setTimeout(() => {
                setMessages(prev => [...prev, {
                    id: 'result-card',
                    sender: 'bot',
                    text: <ResultView inputs={inputs} calculation={calculation} />,
                    type: 'result'
                }]);
            }, 1500);
            break;
    }
    
    // Move to next step if not final
    if (currentStep < 13) {
        setCurrentStep(prev => prev + 1);
    }
  };

  const handleInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    
    addUserMessage(inputValue);
    const value = inputValue;
    setInputValue('');
    handleNextStep(value);
  };

  const handleOptionClick = (option: { label: string, value: any }) => {
    addUserMessage(option.label);
    if (currentStep === 9) { // Special case for transition to Contact form
        handleNextStep(option.value); 
    } else {
        handleNextStep(option.value);
    }
  };

  const submitLead = async (phoneStr: string) => {
    // Lead 생성 로직
    const noteData = {
        age: new Date().getFullYear() - Number(inputs.birthYear),
        job: inputs.jobType,
        debtReason: inputs.debtType,
        isRecentLoan: inputs.isRecentLoan,
        family: inputs.familyCount,
        assets: inputs.assets,
        spouseAssets: inputs.spouseAssets,
        income: inputs.monthlyIncome
    };

    try {
        await createLead({
            source: 'landing_page',
            clientName: inputs.name || '익명',
            phone: phoneStr,
            estimatedDebt: inputs.totalDebt,
            estimatedIncome: inputs.monthlyIncome,
            region: inputs.region,
            notes: JSON.stringify(noteData, null, 2)
        });
    } catch (e) {
        console.error("Lead creation failed", e);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-0 sm:p-4">
        <div className="w-full max-w-md h-[100dvh] sm:h-[800px] bg-slate-900 sm:rounded-3xl shadow-2xl flex flex-col border-x border-slate-800 sm:border relative overflow-hidden">
            {/* Header */}
            <div className="p-4 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 flex items-center justify-between z-10 sticky top-0">
                <div className="flex items-center gap-3">
                    <button onClick={() => navigate(-1)} className="p-1 text-slate-400 hover:text-white"><ArrowLeft size={20}/></button>
                    <div className="relative">
                        <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center border-2 border-slate-800">
                            <ShieldCheck className="text-white" size={20} />
                        </div>
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-slate-900"></div>
                    </div>
                    <div>
                        <h2 className="font-bold text-white text-sm">AI 법률비서 로이</h2>
                        <p className="text-xs text-blue-400 flex items-center gap-1">
                            <RefreshCw size={10} className="animate-spin" /> 실시간 분석 중
                        </p>
                    </div>
                </div>
                <button onClick={() => window.location.reload()} className="text-xs text-slate-500 hover:text-white bg-slate-800 px-2 py-1 rounded">처음부터</button>
            </div>

            {/* Chat Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-slate-900">
                {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in-up`}>
                        {msg.sender === 'bot' && (
                            <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center mr-2 mt-1 shrink-0">
                                <MessageCircle size={16} className="text-blue-500" />
                            </div>
                        )}
                        <div className={`max-w-[80%] rounded-2xl p-4 text-sm leading-relaxed shadow-sm ${
                            msg.sender === 'user' 
                                ? 'bg-blue-600 text-white rounded-tr-none' 
                                : 'bg-slate-800 text-slate-200 rounded-tl-none border border-slate-700'
                        }`}>
                            {typeof msg.text === 'string' ? msg.text.split('\n').map((line, i) => <p key={i} className="min-h-[1.2em]">{line}</p>) : msg.text}
                        </div>
                    </div>
                ))}
                
                {isTyping && (
                    <div className="flex justify-start">
                        <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center mr-2">
                            <MessageCircle size={16} className="text-blue-500" />
                        </div>
                        <div className="bg-slate-800 rounded-2xl rounded-tl-none p-4 flex gap-1 items-center border border-slate-700">
                            <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce"></div>
                            <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce delay-75"></div>
                            <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce delay-150"></div>
                        </div>
                    </div>
                )}
                
                {/* Options Area (if last message has options) */}
                {!isTyping && messages.length > 0 && messages[messages.length - 1].type === 'options' && (
                    <div className="flex flex-col gap-2 mt-2 pl-10">
                        {messages[messages.length - 1].options?.map((opt, idx) => (
                            <button 
                                key={idx} 
                                onClick={() => handleOptionClick(opt)}
                                className="w-full text-left p-3 bg-slate-800/50 hover:bg-blue-900/30 border border-slate-700 hover:border-blue-500/50 rounded-xl text-sm text-slate-200 transition-all flex justify-between items-center group"
                            >
                                {opt.label}
                                <ChevronRight size={16} className="text-slate-500 group-hover:text-blue-400" />
                            </button>
                        ))}
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            {messages.length > 0 && messages[messages.length - 1].type === 'input' && !isTyping && (
                <div className="p-4 bg-slate-900 border-t border-slate-800">
                    <form onSubmit={handleInputSubmit} className="flex gap-2">
                        <input 
                            type="text" 
                            className="flex-1 bg-slate-950 border border-slate-700 rounded-full px-5 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors"
                            placeholder="답변을 입력하세요..."
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            autoFocus
                        />
                        <button type="submit" disabled={!inputValue.trim()} className="bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                            <Send size={20} />
                        </button>
                    </form>
                </div>
            )}
        </div>
    </div>
  );
};

// Result Card Component
const ResultView: React.FC<{ inputs: any, calculation: any }> = ({ inputs, calculation }) => {
    const { monthlyPayment, totalRepayment, months, debtReliefRate, isImpossible, court } = calculation;
    
    if (isImpossible) {
        return (
            <div className="space-y-4">
                <div className="flex items-center gap-2 text-red-400 font-bold mb-2">
                    <AlertTriangle size={20} /> 신청 자격 검토 필요
                </div>
                <p>입력하신 정보로는 개인회생 신청 조건 충족 여부를 판단하기 어렵거나, 월 소득 대비 생계비가 부족할 수 있습니다.</p>
                <div className="bg-slate-950 p-3 rounded-lg text-xs text-slate-400">
                    <p>월 소득: {formatKoreanCurrency(inputs.monthlyIncome)}</p>
                    <p>최저 생계비: {formatKoreanCurrency(calculation.livingCost)}</p>
                </div>
                <p>전문가와 무료로 상담하여 정확한 진단을 받아보세요.</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3 mb-3">
                <span className="text-emerald-400 font-bold text-lg flex items-center gap-1"><CheckCircle2 size={18}/> 신청 가능</span>
                <span className="text-xs bg-slate-950 px-2 py-1 rounded border border-slate-700 text-slate-400">{court}</span>
            </div>
            
            <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-700">
                    <p className="text-xs text-slate-500 mb-1">예상 탕감율</p>
                    <p className="text-xl font-black text-blue-400">{debtReliefRate.toFixed(1)}%</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-700">
                    <p className="text-xs text-slate-500 mb-1">예상 월 변제금</p>
                    <p className="text-xl font-black text-white">{formatNumber(monthlyPayment)}원</p>
                </div>
            </div>

            <ul className="text-xs text-slate-300 space-y-2 bg-slate-950/50 p-3 rounded-lg">
                <li className="flex gap-2"><span className="text-blue-500">✓</span> 변제 기간: <strong>{months}개월</strong> 동안 납부</li>
                <li className="flex gap-2"><span className="text-blue-500">✓</span> 총 변제액: {formatKoreanCurrency(totalRepayment)}</li>
                <li className="flex gap-2"><span className="text-blue-500">✓</span> 총 탕감액: {formatKoreanCurrency(inputs.totalDebt - totalRepayment)}</li>
            </ul>

            <p className="text-xs text-slate-500 mt-2 text-center">* 위 결과는 입력하신 정보를 바탕으로 한 예상치이며, 법원의 실제 심사 결과와 다를 수 있습니다.</p>
        </div>
    );
};

const AlertTriangle = ({ size }: { size: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
);

export default ChatBotPage;
