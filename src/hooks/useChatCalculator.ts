
import { useState, useMemo } from 'react';
import { DEFAULT_SETTINGS, COURT_REGION_MAP_DATA } from '../constants';
import { detectJurisdiction } from '../utils';

// 채팅에서 수집할 사용자 입력 데이터 구조
export interface ChatUserInput {
  region: string;
  birthYear: string;
  jobType: 'worker' | 'business' | 'freelancer' | 'unemployed';
  monthlyIncome: number;
  familyCount: number;
  assets: number;
  spouseAssets: number;
  totalDebt: number;
  debtType: 'general' | 'investment' | 'gambling'; // 채무 사유 (위험도 분석용)
  isRecentLoan: boolean; // 최근 대출 여부
  name: string;
  phone: string;
}

export const useChatCalculator = () => {
  const [inputs, setInputs] = useState<ChatUserInput>({
    region: '',
    birthYear: '1980',
    jobType: 'worker',
    monthlyIncome: 0,
    familyCount: 1,
    assets: 0,
    spouseAssets: 0,
    totalDebt: 0,
    debtType: 'general',
    isRecentLoan: false,
    name: '',
    phone: ''
  });

  const updateInput = (key: keyof ChatUserInput, value: any) => {
    setInputs(prev => ({ ...prev, [key]: value }));
  };

  const calculation = useMemo(() => {
    // 1. 정책 및 법원 설정 로드 (2025년 기준)
    const policy = DEFAULT_SETTINGS.yearlyPolicies[2025];
    const { court } = detectJurisdiction(inputs.region, COURT_REGION_MAP_DATA);
    const courtConfig = DEFAULT_SETTINGS.courtConfigs[court] || DEFAULT_SETTINGS.courtConfigs['서울회생법원']; // Fallback

    // 2. 생계비 계산 (중위소득 60%)
    // 가구원 수에 따른 중위소득 가져오기 (최대 6인, 초과시 로직은 간소화)
    const familySize = Math.min(Math.max(1, inputs.familyCount), 6);
    const medianIncome = policy.medianIncome.values[familySize] || 2392013;
    const livingCost = Math.round(medianIncome * 0.6);

    // 3. 월 가용소득 (변제금)
    // 월 소득 - 생계비
    let monthlyPayment = inputs.monthlyIncome - livingCost;
    if (monthlyPayment < 0) monthlyPayment = 0;

    // 4. 청산가치 (재산) 계산
    // 지역별 면제재산 공제
    let regionGroup = 'Others';
    const regionMapItem = COURT_REGION_MAP_DATA.find(i => inputs.region.includes(i.keyword));
    if (regionMapItem) regionGroup = regionMapItem.region;
    
    // 간소화: 임차보증금이라고 가정하고 공제 (채팅에서는 디테일하게 묻기 어려움)
    const depositRule = policy.depositRules[regionGroup as keyof typeof policy.depositRules];
    // 실제로는 자산 중 보증금 비중을 모르므로, 자산의 50%를 보증금으로 가정하거나, 전체 자산에서 공제하지 않음. 
    // 여기서는 보수적으로 '공제 없음' 또는 '전체 자산'으로 잡되, 배우자 재산 반영 비율을 적용
    
    let liquidationValue = inputs.assets;
    
    // 배우자 재산 반영 (법원 성향)
    if (courtConfig.includeSpouseProperty) {
        liquidationValue += (inputs.spouseAssets * 0.5);
    }

    // 5. 변제 기간 및 총액
    // 기본 36개월
    let months = 36;
    
    // 서울회생법원 + 만 30세 미만(청년) 특례 체크
    const age = new Date().getFullYear() - Number(inputs.birthYear);
    if (court === '서울회생법원' && age < 30) {
        months = 24; // 24개월 단축
    }

    // 주식/코인 탕감 불가 법원 체크 (부산/수원 등은 청산가치 반영)
    if (inputs.debtType === 'investment' && courtConfig.includeCryptoStock) {
        // Chatbot simulation: Simply increase liquidation value logic logic implies payment must cover principal
        // For simplicity in chat: Increase monthly payment if liquidation > payment
    }

    let totalRepayment = monthlyPayment * months;

    // 6. 청산가치 보장 원칙 (총 변제액 >= 청산가치)
    // 변제금이 재산보다 적으면, 변제금을 올린다.
    if (totalRepayment < liquidationValue) {
        monthlyPayment = Math.ceil(liquidationValue / months);
        totalRepayment = monthlyPayment * months;
    }

    // 소득이 너무 적어서 변제금이 0원이거나 생계비 이하인 경우 처리
    const isImpossible = (inputs.monthlyIncome < livingCost) || (inputs.totalDebt > 2500000000); // 25억 초과 (담보포함 간주)

    return {
        court,
        livingCost,
        monthlyPayment,
        totalRepayment,
        months,
        liquidationValue,
        isImpossible,
        debtReliefRate: inputs.totalDebt > 0 ? ((inputs.totalDebt - totalRepayment) / inputs.totalDebt) * 100 : 0,
        age
    };
  }, [inputs]);

  return { inputs, updateInput, calculation };
};
