

import { AppSettings, CourtRegionMapItem, RegionKey, DepositRule, YearlyPolicy, CourtConfig, HousingCostRule, Lead, Notification, FormConfig, LeadHistoryEvent, Contract, FeeData, CallLog, ConsultationRecord, CalendarEvent, PermissionConfig, StatusConfig } from './types';

// Replace this with your actual Google Apps Script Web App URL
export const API_BASE_URL = 'https://script.google.com/macros/s/AKfycbx_YOUR_SCRIPT_ID_HERE/exec'; 

// Set to true to force using mock data for demonstration if backend is not connected
export const USE_MOCK_DATA = true;

const generateYearlyPolicies = (): Record<number, YearlyPolicy> => {
    const policies: Record<number, YearlyPolicy> = {};
    const baseYear = 2025;
    const years = [2025, 2026, 2027, 2028, 2029, 2030];
    const annualIncrease = 1.035;

    const baseMedianIncome = { 1: 2392013, 2: 3932658, 3: 5025353, 4: 6097773, 5: 7100000, 6: 8100000 };
    const baseDepositRules: Record<RegionKey, DepositRule> = {
        'Seoul': { limit: 165000000, deduct: 55000000 },
        'Overcrowded': { limit: 145000000, deduct: 48000000 },
        'Metro': { limit: 85000000, deduct: 28000000 },
        'Others': { limit: 75000000, deduct: 25000000 }
    };
    const baseHousingLimits: Record<RegionKey, Record<number, HousingCostRule>> = {
        'Seoul': { 1: { additionalLimit: 513887, includedInMedian: 255467, totalLimit: 769354 }, 2: { additionalLimit: 838981, includedInMedian: 420008, totalLimit: 1258989 }, 3: { additionalLimit: 1072931, includedInMedian: 536708, totalLimit: 1609639 }, 4: { additionalLimit: 1306366, includedInMedian: 651242, totalLimit: 1957608 }},
        'Overcrowded': { 1: { additionalLimit: 380277, includedInMedian: 255467, totalLimit: 635744 }, 2: { additionalLimit: 620846, includedInMedian: 420008, totalLimit: 1040854 }, 3: { additionalLimit: 793969, includedInMedian: 536708, totalLimit: 1330677 }, 4: { additionalLimit: 966711, includedInMedian: 651242, totalLimit: 1617953 }},
        'Metro': { 1: { additionalLimit: 215833, includedInMedian: 255467, totalLimit: 471300 }, 2: { additionalLimit: 352372, includedInMedian: 420008, totalLimit: 772380 }, 3: { additionalLimit: 450631, includedInMedian: 536708, totalLimit: 987339 }, 4: { additionalLimit: 548674, includedInMedian: 651242, totalLimit: 1199916 }},
        'Others': { 1: { additionalLimit: 164444, includedInMedian: 255467, totalLimit: 419911 }, 2: { additionalLimit: 268474, includedInMedian: 420008, totalLimit: 688482 }, 3: { additionalLimit: 343338, includedInMedian: 536708, totalLimit: 880046 }, 4: { additionalLimit: 418037, includedInMedian: 651242, totalLimit: 1069279 }}
    };
    const baseAssetExemptions = { deposit: 1850000, insurance: 1500000 };
    const baseEducationCost = { additionalLimit: 190000, includedInMedian: 84149, totalLimit: 274149 };
    const baseSpecialEducationCost = { additionalLimit: 500000, includedInMedian: 84149, totalLimit: 584149 };
    const baseMedicalCostIncluded = { 1: 60279, 2: 99103, 3: 126639, 4: 153664 };
    const baseAdultChildCriteria = { minAge: 19, maxAge: 21, incomeLimit: 1000000, grossIncomeLimit: 5000000 };

    for (const year of years) {
        const multiplier = Math.pow(annualIncrease, year - baseYear);
        const newMedianIncomeValues: Record<number, number> = {};
        for (const key in baseMedianIncome) { newMedianIncomeValues[key] = Math.round(baseMedianIncome[key as any] * multiplier); }
        const newDepositRules: Record<RegionKey, DepositRule> = JSON.parse(JSON.stringify(baseDepositRules));
        for (const key in newDepositRules) {
            newDepositRules[key as RegionKey].limit = Math.round(baseDepositRules[key as RegionKey].limit * multiplier / 100000) * 100000;
            newDepositRules[key as RegionKey].deduct = Math.round(baseDepositRules[key as RegionKey].deduct * multiplier / 100000) * 100000;
        }
        const newHousingLimits: Record<RegionKey, Record<number, HousingCostRule>> = JSON.parse(JSON.stringify(baseHousingLimits));
        for (const regionKey in newHousingLimits) {
            for (const sizeKey in newHousingLimits[regionKey as RegionKey]) {
                const rule = newHousingLimits[regionKey as RegionKey][sizeKey];
                rule.additionalLimit = Math.round(rule.additionalLimit * multiplier);
                rule.includedInMedian = Math.round(rule.includedInMedian * multiplier);
                rule.totalLimit = rule.additionalLimit + rule.includedInMedian;
            }
        }
        const newAssetExemptions = { deposit: Math.round(baseAssetExemptions.deposit * multiplier), insurance: Math.round(baseAssetExemptions.insurance * multiplier) };
        const newEducationCost = { additionalLimit: Math.round(baseEducationCost.additionalLimit * multiplier), includedInMedian: Math.round(baseEducationCost.includedInMedian * multiplier), totalLimit: Math.round(baseEducationCost.totalLimit * multiplier) };
        const newSpecialEducationCost = { additionalLimit: Math.round(baseSpecialEducationCost.additionalLimit * multiplier), includedInMedian: Math.round(baseSpecialEducationCost.includedInMedian * multiplier), totalLimit: Math.round(baseSpecialEducationCost.totalLimit * multiplier) };
        const newMedicalCostIncluded: Record<number, number> = {};
        for (const key in baseMedicalCostIncluded) { newMedicalCostIncluded[key] = Math.round(baseMedicalCostIncluded[key as any] * multiplier); }
        const newAdultChildCriteria = { minAge: baseAdultChildCriteria.minAge, maxAge: baseAdultChildCriteria.maxAge, incomeLimit: Math.round(baseAdultChildCriteria.incomeLimit * multiplier), grossIncomeLimit: Math.round(baseAdultChildCriteria.grossIncomeLimit * multiplier) };

        policies[year] = {
            medianIncome: { values: newMedianIncomeValues, incrementOver7: Math.round(923623 * multiplier) },
            depositRules: newDepositRules,
            housingCostLimits: newHousingLimits,
            assetExemptions: newAssetExemptions,
            educationCost: newEducationCost,
            specialEducationCost: newSpecialEducationCost,
            medicalCostIncludedInMedian: newMedicalCostIncluded,
            highIncomeEarnerMultiplier: 1.5,
            highIncomeRepaymentRateThreshold: 0.4,
            adultChildDependentCriteria: newAdultChildCriteria,
        };
    }
    return policies;
};

export const COURT_REGION_MAP_DATA: CourtRegionMapItem[] = [
    { keyword: '가평군', court: '의정부지방법원', region: 'Others' },
    { keyword: '강남구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '강동구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '강릉시', court: '춘천지방법원 강릉지원', region: 'Others' },
    { keyword: '강북구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '강서구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '거제시', court: '창원지방법원', region: 'Others' },
    { keyword: '거창군', court: '창원지방법원', region: 'Others' },
    { keyword: '경산시', court: '대구지방법원', region: 'Others' },
    { keyword: '경주시', court: '대구지방법원', region: 'Others' },
    { keyword: '계룡시', court: '대전지방법원', region: 'Others' },
    { keyword: '고령군', court: '대구지방법원', region: 'Others' },
    { keyword: '고성군', court: '춘천지방법원', region: 'Others' },
    { keyword: '고성군', court: '창원지방법원', region: 'Others' },
    { keyword: '고양시', court: '의정부지방법원', region: 'Overcrowded' },
    { keyword: '고양시 일산서구', court: '의정부지방법원', region: 'Overcrowded' },
    { keyword: '고양시 일산동구', court: '의정부지방법원', region: 'Overcrowded' },
    { keyword: '고양시 덕양구', court: '의정부지방법원', region: 'Overcrowded' },
    { keyword: '고창군', court: '전주지방법원', region: 'Others' },
    { keyword: '고흥군', court: '광주지방법원', region: 'Others' },
    { keyword: '곡성군', court: '광주지방법원', region: 'Others' },
    { keyword: '공주시', court: '대전지방법원', region: 'Others' },
    { keyword: '과천시', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '관악구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '광명시', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '광양시', court: '광주지방법원', region: 'Others' },
    { keyword: '광주광역시', court: '광주지방법원', region: 'Metro' },
    { keyword: '광주광역시 동구', court: '광주지방법원', region: 'Metro' },
    { keyword: '광주광역시 서구', court: '광주지방법원', region: 'Metro' },
    { keyword: '광주광역시 남구', court: '광주지방법원', region: 'Metro' },
    { keyword: '광주광역시 북구', court: '광주지방법원', region: 'Metro' },
    { keyword: '광주광역시 광산구', court: '광주지방법원', region: 'Metro' },
    { keyword: '광주시', court: '수원회생법원', region: 'Metro' },
    { keyword: '광진구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '괴산군', court: '청주지방법원', region: 'Others' },
    { keyword: '구례군', court: '광주지방법원', region: 'Others' },
    { keyword: '구로구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '구리시', court: '의정부지방법원', region: 'Overcrowded' },
    { keyword: '구미시', court: '대구지방법원', region: 'Others' },
    { keyword: '군산시', court: '전주지방법원', region: 'Others' },
    { keyword: '군위군', court: '대구지방법원', region: 'Others' },
    { keyword: '군포시', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '금산군', court: '대전지방법원', region: 'Others' },
    { keyword: '금천구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '김제시', court: '전주지방법원', region: 'Others' },
    { keyword: '김천시', court: '대구지방법원', region: 'Others' },
    { keyword: '김포시', court: '인천지방법원', region: 'Overcrowded' },
    { keyword: '김해시', court: '창원지방법원', region: 'Others' },
    { keyword: '나주시', court: '광주지방법원', region: 'Others' },
    { keyword: '남양주시  (별내동,읍 면 단위)', court: '의정부지방법원', region: 'Others' },
    { keyword: '남양주시 (호평동, 평내동, 금곡동, 일패동, 이패동, 삼패동, 가운동, 수석동, 지금동 및 도농동)', court: '의정부지방법원', region: 'Overcrowded' },
    { keyword: '남원시', court: '전주지방법원', region: 'Others' },
    { keyword: '남해군', court: '창원지방법원', region: 'Others' },
    { keyword: '노원구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '논산시', court: '대전지방법원', region: 'Others' },
    { keyword: '단양군', court: '청주지방법원', region: 'Others' },
    { keyword: '담양군', court: '광주지방법원', region: 'Others' },
    { keyword: '당진군', court: '대전지방법원', region: 'Others' },
    { keyword: '대구광역시', court: '대구지방법원', region: 'Metro' },
    { keyword: '대구광역시 중구', court: '대구지방법원', region: 'Metro' },
    { keyword: '대구광역시 동구', court: '대구지방법원', region: 'Metro' },
    { keyword: '대구광역시 서구', court: '대구지방법원', region: 'Metro' },
    { keyword: '대구광역시 남구', court: '대구지방법원', region: 'Metro' },
    { keyword: '대구광역시 북구', court: '대구지방법원', region: 'Metro' },
    { keyword: '대구광역시 수성구', court: '대구지방법원', region: 'Metro' },
    { keyword: '대구광역시 달서구', court: '대구지방법원', region: 'Metro' },
    { keyword: '대구광역시 달성군', court: '대구지방법원', region: 'Metro' },
    { keyword: '대구광역시 군위군', court: '대구지방법원', region: 'Metro' },
    { keyword: '대전광역시 ', court: '대전지방법원', region: 'Metro' },
    { keyword: '대전광역시 유성구', court: '대전지방법원', region: 'Metro' },
    { keyword: '대전광역시 대덕구', court: '대전지방법원', region: 'Metro' },
    { keyword: '대전광역시 서구', court: '대전지방법원', region: 'Metro' },
    { keyword: '대전광역시 중구', court: '대전지방법원', region: 'Metro' },
    { keyword: '대전광역시 동구', court: '대전지방법원', region: 'Metro' },
    { keyword: '도봉구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '동대문구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '동두천시', court: '의정부지방법원', region: 'Others' },
    { keyword: '동작구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '동탄시', court: '수원회생법원', region: 'Others' },
    { keyword: '동해시', court: '춘천지방법원 강릉지원', region: 'Others' },
    { keyword: '마포구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '목포시', court: '광주지방법원', region: 'Others' },
    { keyword: '무안군', court: '광주지방법원', region: 'Others' },
    { keyword: '무주군', court: '전주지방법원', region: 'Others' },
    { keyword: '문경시', court: '대구지방법원', region: 'Others' },
    { keyword: '밀양시', court: '창원지방법원', region: 'Others' },
    { keyword: '보령시', court: '대전지방법원', region: 'Others' },
    { keyword: '보성군', court: '광주지방법원', region: 'Others' },
    { keyword: '보은군', court: '청주지방법원', region: 'Others' },
    { keyword: '봉화군', court: '대구지방법원', region: 'Others' },
    { keyword: '부산광역시', court: '부산회생법원', region: 'Others' },
    { keyword: '부산광역시 강서구', court: '부산회생법원', region: 'Others' },
    { keyword: '부산광역시 금정구', court: '부산회생법원', region: 'Others' },
    { keyword: '부산광역시 기장군', court: '부산회생법원', region: 'Others' },
    { keyword: '부산광역시 남구', court: '부산회생법원', region: 'Others' },
    { keyword: '부산광역시 동구', court: '부산회생법원', region: 'Others' },
    { keyword: '부산광역시 동래구', court: '부산회생법원', region: 'Others' },
    { keyword: '부산광역시 부산진구', court: '부산회생법원', region: 'Others' },
    { keyword: '부산광역시 북구', court: '부산회생법원', region: 'Others' },
    { keyword: '부산광역시 사상구', court: '부산회생법원', region: 'Others' },
    { keyword: '부산광역시 사하구', court: '부산회생법원', region: 'Others' },
    { keyword: '부산광역시 서구', court: '부산회생법원', region: 'Others' },
    { keyword: '부산광역시 수영구', court: '부산회생법원', region: 'Others' },
    { keyword: '부산광역시 연제구', court: '부산회생법원', region: 'Others' },
    { keyword: '부산광역시 영도구', court: '부산회생법원', region: 'Others' },
    { keyword: '부산광역시 중구', court: '부산회생법원', region: 'Others' },
    { keyword: '부산광역시 해운대구', court: '부산회생법원', region: 'Others' },
    { keyword: '부안군', court: '전주지방법원', region: 'Others' },
    { keyword: '부여군', court: '대전지방법원', region: 'Others' },
    { keyword: '부천시', court: '인천지방법원', region: 'Overcrowded' },
    { keyword: '사천시', court: '창원지방법원', region: 'Others' },
    { keyword: '산청군', court: '창원지방법원', region: 'Others' },
    { keyword: '삼척시', court: '춘천지방법원 강릉지원', region: 'Others' },
    { keyword: '상주시', court: '대구지방법원', region: 'Others' },
    { keyword: '서귀포시', court: '제주지방법원', region: 'Others' },
    { keyword: '서대문구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '서산시', court: '대전지방법원', region: 'Others' },
    { keyword: '서천군', court: '대전지방법원', region: 'Others' },
    { keyword: '서초구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '서울시', court: '서울회생법원', region: 'Seoul' },
    { keyword: '성남시', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '성남시 분당구', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '성남시 수정구', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '성남시 중원구', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '성동구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '성북구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '성주군', court: '대구지방법원', region: 'Others' },
    { keyword: '세종시', court: '대전지방법원', region: 'Others' },
    { keyword: '속초시', court: '춘천지방법원', region: 'Others' },
    { keyword: '송파구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '수원시', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '수원시 장안구', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '수원시 권선구', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '수원시 팔달구', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '수원시 영통구', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '순창군', court: '전주지방법원', region: 'Others' },
    { keyword: '순천시', court: '광주지방법원', region: 'Others' },
    { keyword: '시흥시', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '신안군', court: '광주지방법원', region: 'Others' },
    { keyword: '아산시', court: '대전지방법원', region: 'Others' },
    { keyword: '안동시', court: '대구지방법원', region: 'Others' },
    { keyword: '안산시', court: '수원회생법원', region: 'Metro' },
    { keyword: '안산시 상록구', court: '수원회생법원', region: 'Metro' },
    { keyword: '안산시 단원구', court: '수원회생법원', region: 'Metro' },
    { keyword: '안성시', court: '수원회생법원', region: 'Others' },
    { keyword: '안양시', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '안양시 만안구', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '안양시 동안구', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '양구군', court: '춘천지방법원', region: 'Others' },
    { keyword: '양산시', court: '울산지방법원', region: 'Others' },
    { keyword: '양양군', court: '춘천지방법원', region: 'Others' },
    { keyword: '양주시', court: '의정부지방법원', region: 'Others' },
    { keyword: '양천구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '양평군', court: '수원회생법원', region: 'Others' },
    { keyword: '여수시', court: '광주지방법원', region: 'Others' },
    { keyword: '여주군', court: '수원회생법원', region: 'Others' },
    { keyword: '연기군', court: '대전지방법원', region: 'Others' },
    { keyword: '연천군', court: '의정부지방법원', region: 'Others' },
    { keyword: '영광군', court: '광주지방법원', region: 'Others' },
    { keyword: '영덕군', court: '대구지방법원', region: 'Others' },
    { keyword: '영동군', court: '청주지방법원', region: 'Others' },
    { keyword: '영등포구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '영암군', court: '광주지방법원', region: 'Others' },
    { keyword: '영양군', court: '대구지방법원', region: 'Others' },
    { keyword: '영월군', court: '춘천지방법원', region: 'Others' },
    { keyword: '영주시', court: '대구지방법원', region: 'Others' },
    { keyword: '영천시', court: '대구지방법원', region: 'Others' },
    { keyword: '예산군', court: '대전지방법원', region: 'Others' },
    { keyword: '예천군', court: '대구지방법원', region: 'Others' },
    { keyword: '오산시', court: '수원회생법원', region: 'Others' },
    { keyword: '옥천군', court: '청주지방법원', region: 'Others' },
    { keyword: '완도군', court: '광주지방법원', region: 'Others' },
    { keyword: '완주군', court: '전주지방법원', region: 'Others' },
    { keyword: '용산구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '용인시 처인구', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '용인시 기흥구', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '용인시 수지구', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '울릉군', court: '대구지방법원', region: 'Others' },
    { keyword: '울산광역시', court: '울산지방법원', region: 'Metro' },
    { keyword: '울산광역시 중구', court: '울산지방법원', region: 'Metro' },
    { keyword: '울산광역시 남구', court: '울산지방법원', region: 'Metro' },
    { keyword: '울산광역시 동구', court: '울산지방법원', region: 'Metro' },
    { keyword: '울산광역시 북구', court: '울산지방법원', region: 'Metro' },
    { keyword: '울산광역시 울주군', court: '울산지방법원', region: 'Metro' },
    { keyword: '울진군', court: '대구지방법원', region: 'Others' },
    { keyword: '원주시', court: '춘천지방법원', region: 'Others' },
    { keyword: '은평구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '음성군', court: '청주지방법원', region: 'Others' },
    { keyword: '의령군', court: '창원지방법원', region: 'Others' },
    { keyword: '의성군', court: '대구지방법원', region: 'Others' },
    { keyword: '의왕시', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '의정부시', court: '의정부지방법원', region: 'Overcrowded' },
    { keyword: '이천시', court: '수원회생법원', region: 'Metro' },
    { keyword: '익산시', court: '전주지방법원', region: 'Others' },
    { keyword: '인제군', court: '춘천지방법원', region: 'Others' },
    { keyword: '인천광역시 강화군', court: '인천지방법원', region: 'Others' },
    { keyword: '인천광역시 계양구', court: '인천지방법원', region: 'Overcrowded' },
    { keyword: '인천광역시 남동구', court: '인천지방법원', region: 'Overcrowded' },
    { keyword: '인천광역시 남동구 (남동구 산업단지)', court: '인천지방법원', region: 'Metro' },
    { keyword: '인천광역시 동구', court: '인천지방법원', region: 'Overcrowded' },
    { keyword: '인천광역시 미추홀구', court: '인천지방법원', region: 'Overcrowded' },
    { keyword: '인천광역시 부평구', court: '인천지방법원', region: 'Overcrowded' },
    { keyword: '인천광역시 서구', court: '인천지방법원', region: 'Overcrowded' },
    { keyword: '인천광역시 서구 (대곡동 불노동 마전동 금곡동 오류동 왕길동 당하동 원당동)', court: '인천지방법원', region: 'Metro' },
    { keyword: '인천광역시 연수구', court: '인천지방법원', region: 'Overcrowded' },
    { keyword: '인천광역시 연수구 (송도매립지)', court: '인천지방법원', region: 'Metro' },
    { keyword: '인천광역시 옹진군', court: '인천지방법원', region: 'Others' },
    { keyword: '인천광역시 중구', court: '인천지방법원', region: 'Overcrowded' },
    { keyword: '인천광역시 중구 (운남동, 운복동, 운서동, 중산동, 남북동, 덕교동, 을왕동, 무의동, 연수구 송도매립지)', court: '인천지방법원', region: 'Metro' },
    { keyword: '장성군', court: '광주지방법원', region: 'Others' },
    { keyword: '장수군', court: '전주지방법원', region: 'Others' },
    { keyword: '장흥군', court: '광주지방법원', region: 'Others' },
    { keyword: '전주시', court: '전주지방법원', region: 'Others' },
    { keyword: '전주시 완산구', court: '전주지방법원', region: 'Others' },
    { keyword: '전주시 덕진구', court: '전주지방법원', region: 'Others' },
    { keyword: '정선군', court: '춘천지방법원', region: 'Others' },
    { keyword: '정읍시', court: '전주지방법원', region: 'Others' },
    { keyword: '제주시', court: '제주지방법원', region: 'Others' },
    { keyword: '제천시', court: '청주지방법원', region: 'Others' },
    { keyword: '종로구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '중구(서울)', court: '서울회생법원', region: 'Seoul' },
    { keyword: '중랑구', court: '서울회생법원', region: 'Seoul' },
    { keyword: '증평군', court: '청주지방법원', region: 'Others' },
    { keyword: '진도군', court: '광주지방법원', region: 'Others' },
    { keyword: '진안군', court: '전주지방법원', region: 'Others' },
    { keyword: '진주시', court: '창원지방법원', region: 'Others' },
    { keyword: '진천군', court: '청주지방법원', region: 'Others' },
    { keyword: '창녕군', court: '창원지방법원', region: 'Others' },
    { keyword: '창원시', court: '창원지방법원', region: 'Others' },
    { keyword: '창원시 의창구', court: '창원지방법원', region: 'Others' },
    { keyword: '창원시 성산구', court: '창원지방법원', region: 'Others' },
    { keyword: '창원시 마산회원구', court: '창원지방법원', region: 'Others' },
    { keyword: '창원시 마산합포구', court: '창원지방법원', region: 'Others' },
    { keyword: '창원시 진해구', court: '창원지방법원', region: 'Others' },
    { keyword: '천안시', court: '대전지방법원', region: 'Others' },
    { keyword: '천안시 동남구', court: '대전지방법원', region: 'Others' },
    { keyword: '천안시 서북구', court: '대전지방법원', region: 'Others' },
    { keyword: '철원군', court: '의정부지방법원', region: 'Others' },
    { keyword: '청도군', court: '대구지방법원', region: 'Others' },
    { keyword: '청송군', court: '대구지방법원', region: 'Others' },
    { keyword: '청양군', court: '대전지방법원', region: 'Others' },
    { keyword: '청원군', court: '청주지방법원', region: 'Others' },
    { keyword: '청주시', court: '청주지방법원', region: 'Others' },
    { keyword: '청주시 상당구', court: '청주지방법원', region: 'Others' },
    { keyword: '청주시 청원구', court: '청주지방법원', region: 'Others' },
    { keyword: '청주시 흥덕구', court: '청주지방법원', region: 'Others' },
    { keyword: '청주시 서원구', court: '청주지방법원', region: 'Others' },
    { keyword: '춘천시', court: '춘천지방법원', region: 'Others' },
    { keyword: '충주시', court: '청주지방법원', region: 'Others' },
    { keyword: '칠곡군', court: '대구지방법원', region: 'Others' },
    { keyword: '태백시', court: '춘천지방법원', region: 'Others' },
    { keyword: '태안군', court: '대전지방법원', region: 'Others' },
    { keyword: '통영시', court: '창원지방법원', region: 'Others' },
    { keyword: '파주시', court: '의정부지방법원', region: 'Metro' },
    { keyword: '평창군', court: '춘천지방법원', region: 'Others' },
    { keyword: '평택시', court: '수원회생법원', region: 'Metro' },
    { keyword: '포천시', court: '의정부지방법원', region: 'Others' },
    { keyword: '포항시 남구', court: '대구지방법원', region: 'Others' },
    { keyword: '포항시 북구', court: '대구지방법원', region: 'Others' },
    { keyword: '포항시', court: '대구지방법원', region: 'Others' },
    { keyword: '하남시', court: '수원회생법원', region: 'Overcrowded' },
    { keyword: '하동군', court: '창원지방법원', region: 'Others' },
    { keyword: '함안군', court: '창원지방법원', region: 'Others' },
    { keyword: '함양군', court: '창원지방법원', region: 'Others' },
    { keyword: '함평군', court: '광주지방법원', region: 'Others' },
    { keyword: '합천군', court: '창원지방법원', region: 'Others' },
    { keyword: '해남군', court: '광주지방법원', region: 'Others' },
    { keyword: '홍성군', court: '대전지방법원', region: 'Others' },
    { keyword: '홍천군', court: '춘천지방법원', region: 'Others' },
    { keyword: '화성시', court: '수원회생법원', region: 'Others' },
    { keyword: '화성시 동탄', court: '수원회생법원', region: 'Others' },
    { keyword: '화성시 병점', court: '수원회생법원', region: 'Others' },
    { keyword: '화순군', court: '광주지방법원', region: 'Others' },
    { keyword: '화천군', court: '춘천지방법원', region: 'Others' },
    { keyword: '횡성군', court: '춘천지방법원', region: 'Others' }
];

const generateCourtConfigs = (): Record<string, CourtConfig> => {
    const configs: Record<string, CourtConfig> = {};
    const courts = ['서울회생법원', '의정부지방법원', '인천지방법원', '수원회생법원', '춘천지방법원', '대전지방법원', '청주지방법원', '대구지방법원', '부산회생법원', '울산지방법원', '창원지방법원', '광주지방법원', '전주지방법원', '제주지방법원', '대전회생법원', '대구회생법원', '광주회생법원'];
    courts.forEach(court => {
        configs[court] = { description: '', includeSpouseProperty: true, includeCryptoStock: true, allow24Month: court === '서울회생법원', allowAdditionalLivingCost: true, allowOtherLivingCost: false };
    });
    return configs;
};

const DEFAULT_PERMISSIONS: PermissionConfig = {
  admin: { manage_users: true, access_settings: true, view_all_leads: true, assign_leads: true, delete_data: true, export_data: true, manage_contracts: true, manage_fees: true },
  sub_admin: { manage_users: false, access_settings: true, view_all_leads: true, assign_leads: true, delete_data: false, export_data: true, manage_contracts: true, manage_fees: true },
  correction_officer: { manage_users: false, access_settings: false, view_all_leads: false, assign_leads: false, delete_data: false, export_data: false, manage_contracts: false, manage_fees: false },
  user: { manage_users: false, access_settings: false, view_all_leads: false, assign_leads: false, delete_data: false, export_data: false, manage_contracts: true, manage_fees: true }
};

// NEW: Default Status Configuration
const DEFAULT_STATUS_CONFIG: StatusConfig = {
  preContract: [
    { key: 'unreachable', label: '부재중', color: 'bg-gray-500' },
    { key: 'callback_scheduled', label: '재통화예정', color: 'bg-yellow-500' },
    { key: 'managing', label: '관리중', color: 'bg-blue-400' },
    { key: 'consulting', label: '상담진행중', color: 'bg-indigo-500' },
    { key: 'impossible', label: '진행불가', color: 'bg-red-500' },
    { key: 'client_cancelled', label: '고객취소요청', color: 'bg-red-400' },
    { key: 'docs_guidance', label: '서류안내', color: 'bg-purple-500' },
    { key: 'contract_sent', label: '계약서 발송', color: 'bg-orange-500' },
  ],
  postContract: [
    { key: 'contracted', label: '수임계약 완료', color: 'bg-emerald-600' },
    { key: 'preparing_docs', label: '서류준비중', color: 'bg-teal-500' },
    { key: 'filing_completed', label: '법원접수완료', color: 'bg-blue-600' },
    { key: 'commencement', label: '개시중', color: 'bg-cyan-600' },
    { key: 'correction', label: '보정중', color: 'bg-amber-600' },
    { key: 'approval', label: '인가완료', color: 'bg-green-600' },
    { key: 'discharge', label: '면책', color: 'bg-slate-600' },
  ]
};

const DEFAULT_CASE_TYPES: { key: string; label: string }[] = [
  { key: 'individual_rehab', label: '개인회생' },
  { key: 'bankruptcy', label: '파산' },
  { key: 'new_start', label: '새출발' },
  { key: 'credit_recovery', label: '신용회복' },
];

export const DEFAULT_SETTINGS: AppSettings = {
  activeVersion: "2025_K1",
  leibniz: { m24: 1.04, m36: 1.07, m48: 1.095, m60: 1.12 },
  policy: { pminThreshold: 50000000, pminRateBelow: 0.05, pminRateAbove: 0.03, pminFixedAbove: 1000000, overpaymentWarnRatio: 1.2, insuranceWarnRatio: 0.3, reduceMax36: 0.10, reduceMax60: 0.20 },
  aiConfig: {
    reportGenerator: { model: 'gemini-2.5-flash', prompt: `[고객명]님, 개인회생 상담 결과 보고서입니다...`, defaultTone: 'formal', defaultLength: 'medium' },
    statementGenerator: { model: 'gemini-2.5-flash', prompt: `당신은 법률 전문가입니다. 개인회생 사건에 제출할 진술서를 작성해주세요...` },
    imageLeadExtractor: { model: 'gemini-3-pro-preview', prompt: "이 이미지에서 고객 DB 정보를 추출해줘..." },
    callSummarizer: { model: 'gemini-2.5-flash', prompt: `다음 통화 녹취록을 요약해줘...` }
  },
  dbVendors: ['온라인광고', '소개', '엑셀업로드', '수기입력', '기타'],
  caseTypes: DEFAULT_CASE_TYPES,
  courtRegionMap: COURT_REGION_MAP_DATA,
  courtConfigs: generateCourtConfigs(),
  yearlyPolicies: generateYearlyPolicies(),
  permissions: DEFAULT_PERMISSIONS,
  statusConfig: DEFAULT_STATUS_CONFIG,
};

export const MOCK_COMPUTE_RESPONSE = {
  caseId: "C-2025-0001",
  ownerId: 'user-1',
  status: 'consulting',
  client: { name: "김철수", age: 38, monthlyIncome: 2500000, dependents: 1, court: "서울회생법원", residence: "서울 송파구" },
  base: { disposable: 500000, living: 2000000, debtTotal: 150000000, liq: 30000000 },
  allow2435: true,
  rows: [], 
  top3: [ { label: "기간 연장안", m: 48, monthly: 1900000, total: 91200000, needCutPct: 0.12, mode: "연장", why: "월 부담 최소화", limits: "감액 12%" } ],
  preferred: { m: 48, monthly: 1900000, total: 91200000, mode: "연장", why: "월 부담 최소화" },
  alerts: [],
  rawIntake: { ownerId: 'user-1', clientName: '김철수', phoneNumber: '010-1234-5678', birthDate: '1987-05-21', consultDate: '2025-07-10', applyYear: 2025, dbVendor: 'manual', prevHistory: { exists: false }, caseType: 'individual_rehab', residence: '서울 송파구', workplace: '서울 강남구', selectedCourt: '서울회생법원', maritalStatus: 'married', minorChildren: 1, minorChildrenFullRecognition: false, otherDependents: 0, incomeSources: [{ id: 'inc-1', type: 'worker', amount: 2500000, tenureYears: 5, payType: 'bank' }], monthlyLivingCost: 1435208, monthlyRent: 500000, monthlyInsurance: 150000, extraLivingCost: { utilities: 0, education: 0, specialEducation: 0, medical: 0, other: 0, highIncomeExtraLimit: 0 }, specialCircumstances: { singleParent: false, basicLivelihood: false, rentFraud: false, severeDisability: false }, assets: [], debts: [], consultationLogs: [{ id: 'log-mock-initial', date: '2025-07-10T10:00:00Z', consultantId: 'user-1', consultantName: '김상담', content: 'Mock intake data for display purposes.' }] }
};

const defaultHistory: LeadHistoryEvent[] = [ { action: '생성', timestamp: new Date(Date.now() - 2 * 86400000).toISOString(), actorName: '시스템', notes: 'Source: Manual' } ];

export const MOCK_LEADS: Lead[] = [
    { id: "lead-1", source: "manual", status: "managing", clientName: "박성호", phone: "010-3333-2222", estimatedDebt: 50000000, region: "서울 강남구", createdAt: new Date(Date.now() - 86400000 * 5).toISOString(), history: defaultHistory },
    { id: "lead-2", source: "excel", status: "consulting", assigneeId: "user-1", assigneeName: "김상담", clientName: "최지민", phone: "010-4444-5555", estimatedDebt: 80000000, region: "경기 성남시", createdAt: new Date(Date.now() - 86400000 * 4).toISOString(), history: [ ...defaultHistory, { action: '배정', timestamp: new Date(Date.now() - 86400000 * 3).toISOString(), actorName: '시스템 관리자', notes: '-> 김상담' }], relatedCaseId: "C-2025-0004" },
    { id: "lead-3", source: "landing_page", status: "managing", clientName: "배수지", phone: "010-1111-2222", estimatedDebt: 120000000, region: "서울 서초구", createdAt: new Date(Date.now() - 86400000 * 3).toISOString(), history: defaultHistory },
    { id: "lead-4", source: "manual", status: "unreachable", clientName: "박보검", phone: "010-7777-8888", estimatedDebt: 70000000, region: "부산 해운대구", createdAt: new Date(Date.now() - 86400000 * 2).toISOString(), history: defaultHistory },
    { id: "lead-5", source: "excel", status: "consulting", assigneeId: "user-1", assigneeName: "김상담", clientName: "윤서아", phone: "010-8888-9999", estimatedDebt: 95000000, region: "경기 수원시", createdAt: new Date(Date.now() - 86400000 * 1).toISOString(), history: [ ...defaultHistory, { action: '배정', timestamp: new Date().toISOString(), actorName: '시스템 관리자', notes: '-> 김상담' }] },
    { id: "lead-6", source: "landing_page", status: "contract_sent", assigneeId: "user-2", assigneeName: "이전문", clientName: "하윤호", phone: "010-9999-0000", estimatedDebt: 45000000, region: "인천 남동구", createdAt: new Date().toISOString(), history: [ ...defaultHistory, { action: '배정', timestamp: new Date().toISOString(), actorName: '시스템 관리자', notes: '-> 이전문' }], relatedCaseId: "C-2025-0012" }
];

export const MOCK_NOTIFICATIONS: Notification[] = [
    { id: 'noti-1', userId: 'user-1', message: '새로운 영업 DB [배수지]님이 배정되었습니다.', read: false, createdAt: new Date().toISOString(), link: '/leads' },
    { id: 'noti-2', userId: 'user-2', message: '[손예진]님의 수임료 납부일이 지났습니다.', read: true, createdAt: new Date(Date.now() - 86400000 * 2).toISOString(), link: '/fees' },
    { id: 'noti-3', userId: 'officer-1', message: '[김철수]님의 법원 접수 요청이 도착했습니다.', read: false, createdAt: new Date().toISOString(), link: '/case/C-2025-0001/filing-summary' },
];
export const MOCK_FORMS: FormConfig[] = [];
export const DEFAULT_CONTRACT_CLAUSES = [];

export const MOCK_CALL_LOGS: CallLog[] = [
  { CallID: 'call-1', CaseID: 'C-2025-0001', ownerId: 'user-1', ownerName: '김상담', PhoneNumber: '010-1234-5678', FileName: '20250710_kimcheolsu.mp3', Type: 'audio', UploadTime: new Date(Date.now() - 86400000 * 3).toISOString(), TextLink: '', AudioLink: '#', Summary: 'AI 요약 완료: 고객은 월 변제금 감액을 강력히 희망하며, 배우자 재산 공개에 다소 비협조적인 태도를 보임. 추가 설득 필요.', Status: 'DONE' },
  { CallID: 'call-2', CaseID: 'C-2025-0007', ownerId: 'user-1', ownerName: '김상담', PhoneNumber: '010-7777-8888', FileName: '20250711_hanjimin.txt', Type: 'text', UploadTime: new Date(Date.now() - 86400000 * 2).toISOString(), TextLink: '#', AudioLink: '', Summary: '', Status: 'READY' },
];

export const MOCK_CONSULTATION_HISTORY: ConsultationRecord[] = [
    { id: "hist-1", ownerId: "user-1", ownerName: "김상담", caseId: "C-2025-0001", clientName: "김철수", phone: "010-1234-5678", consultDate: "2025-07-10", caseType: "individual_rehab", status: "consulting", debtAmount: 150000000, notes: "초기 상담 완료. 배우자 재산 관련 추가 서류 필요." },
    { id: "hist-2", ownerId: "user-2", ownerName: "이전문", caseId: "C-2025-0002", clientName: "이영희", phone: "010-2222-3333", consultDate: "2025-07-08", caseType: "individual_rehab", status: "commencement", debtAmount: 85000000, notes: "계약 완료 후 개시 결정. 변제 수행 중." },
    { id: "hist-3", ownerId: "user-1", ownerName: "김상담", caseId: "C-2025-0003", clientName: "박현수", phone: "010-3333-4444", consultDate: "2025-07-05", caseType: "bankruptcy", status: "consulting", debtAmount: 230000000, notes: "소득 불안정으로 파산 상담으로 전환. 재산 목록 확인 필요." },
    { id: "hist-4", ownerId: "user-1", ownerName: "김상담", caseId: "C-2025-0004", clientName: "최지민", phone: "010-4444-5555", consultDate: "2025-07-15", caseType: "individual_rehab", status: "docs_guidance", debtAmount: 90000000, notes: "최근 대출 많음. 기각 사유 소명 필요. 계약서 초안 작성 완료." },
    { id: "hist-5", ownerId: "user-1", ownerName: "김상담", caseId: "C-2025-0005", clientName: "정우성", phone: "010-5555-6666", consultDate: "2025-07-18", caseType: "individual_rehab", status: "impossible", debtAmount: 40000000, notes: "소득 기준 미달로 개인회생 불가 안내." },
    { id: "hist-6", ownerId: "user-1", ownerName: "김상담", caseId: "C-2025-0006", clientName: "강하늘", phone: "010-6666-7777", consultDate: "2024-12-10", caseType: "individual_rehab", status: "approval", debtAmount: 120000000, notes: "인가 결정 완료. 변제 수행 중." },
    { id: "hist-7", ownerId: "user-1", ownerName: "김상담", caseId: "C-2025-0007", clientName: "한지민", phone: "010-7777-8888", consultDate: "2025-07-25", caseType: "individual_rehab", status: "consulting", debtAmount: 350000000, notes: "고액 채무. 전문직 회생 검토. 통화 기록 있음." },
    { id: "hist-8", ownerId: "user-1", ownerName: "김상담", caseId: "C-2025-0008", clientName: "송중기", phone: "010-8888-9999", consultDate: "2025-07-28", caseType: "individual_rehab", status: "contract_sent", debtAmount: 180000000, notes: "배우자 재산 50% 반영 동의. 계약서 발송 후 서명 대기중." },
    { id: "hist-9", ownerId: "user-2", ownerName: "이전문", caseId: "C-2025-0009", clientName: "손예진", phone: "010-1212-3434", consultDate: "2025-06-10", caseType: "individual_rehab", status: "contracted", debtAmount: 75000000, notes: "계약 완료. 수임료 1회차 연체." },
    { id: "hist-10", ownerId: "user-2", ownerName: "이전문", caseId: "C-2025-0010", clientName: "공유", phone: "010-5656-7878", consultDate: "2025-08-01", caseType: "individual_rehab", status: "callback_scheduled", debtAmount: 60000000, notes: "DB 이관 후 금일 상담 예정." }
];

const today = new Date();
const formatDate = (d: Date) => d.toISOString().split('T')[0];
export const MOCK_CALENDAR_EVENTS: CalendarEvent[] = [
    { id: 'evt-1', ownerId: 'user-1', ownerName: '김상담', title: '김철수님 후속 상담', date: formatDate(today), time: '14:00', type: 'consult', clientName: '김철수', status: 'pending' },
    { id: 'evt-2', ownerId: 'user-2', ownerName: '이전문', title: '공유님 1차 상담', date: formatDate(today), time: '11:00', type: 'consult', clientName: '공유', status: 'pending' },
    { id: 'evt-3', ownerId: 'user-2', ownerName: '이전문', title: '손예진님 수임료 납부일', date: formatDate(new Date(today.getTime() - 86400000 * 5)), time: '18:00', type: 'payment', clientName: '손예진', status: 'overdue' },
    { id: 'evt-4', ownerId: 'user-1', ownerName: '김상담', title: '강하늘님 채권자집회기일', date: formatDate(new Date(today.getTime() + 86400000 * 14)), time: '10:30', type: 'court', clientName: '강하늘', status: 'pending' }
];
export const MOCK_FEES: FeeData[] = [
    { caseId: 'C-2025-0002', ownerId: 'user-2', ownerName: '이전문', clientName: '이영희', totalFee: 2400000, paidAmount: 800000, remainingAmount: 1600000, installments: Array(6).fill(0).map((_, i) => ({ id: `fee-2-${i}`, dueDate: `2025-08-${10+i}`, amount: 400000, isPaid: i < 2, paidDate: i < 2 ? `2025-0${8+i}-10` : undefined, paidAmount: i < 2 ? 400000 : 0 }))},
    { caseId: 'C-2025-0009', ownerId: 'user-2', ownerName: '이전문', clientName: '손예진', totalFee: 2100000, paidAmount: 0, remainingAmount: 2100000, installments: Array(3).fill(0).map((_, i) => ({ id: `fee-9-${i}`, dueDate: `2025-0${7+i}-15`, amount: 700000, isPaid: false, paidAmount: 0 }))},
    { caseId: 'C-2025-0006', ownerId: 'user-1', ownerName: '김상담', clientName: '강하늘', totalFee: 2000000, paidAmount: 2000000, remainingAmount: 0, installments: Array(4).fill(0).map((_, i) => ({ id: `fee-6-${i}`, dueDate: `2025-0${1+i}-05`, amount: 500000, isPaid: true, paidDate: `2025-0${1+i}-05`, paidAmount: 500000 }))},
    { caseId: 'C-2025-0008', ownerId: 'user-1', ownerName: '김상담', clientName: '송중기', totalFee: 3000000, paidAmount: 0, remainingAmount: 3000000, installments: Array(5).fill(0).map((_, i) => ({ id: `fee-8-${i}`, dueDate: `2025-0${9+i}-20`, amount: 600000, isPaid: false, paidAmount: 0 }))},
];
export const MOCK_CONTRACTS: Contract[] = [
    { id: 'cnt-2', caseId: 'C-2025-0002', ownerId: 'user-2', status: 'completed', clientInfo: { name: '이영희', phone: '010-2222-3333', residentId: '880202-2******', email: 'yh@test.com', address: '경기 용인시' }, fees: { totalAttorneyFee: 2400000, serviceFee: 218400, stampFee: 32000, certFee: 4000, civilDeposit: 0, otherCosts: 0, creditorCount: 5, schedule:[] }, clauses: [], contractDate: '2025-07-08', attorneyName: '김리걸', handlerName: '이전문', createdDate: '2025-07-08', sentDate: '2025-07-08', signedDate: '2025-07-09', completedDate: '2025-07-09' },
    { id: 'cnt-4', caseId: 'C-2025-0004', ownerId: 'user-1', status: 'draft', clientInfo: { name: '최지민', phone: '010-4444-5555', residentId: '', email: '', address: '경기 성남시' }, fees: { totalAttorneyFee: 2200000, serviceFee: 218400, stampFee: 32000, certFee: 4000, civilDeposit: 0, otherCosts: 0, creditorCount: 8, schedule:[] }, clauses: [], contractDate: '2025-07-15', attorneyName: '김리걸', handlerName: '김상담', createdDate: '2025-07-15' },
    { id: 'cnt-8', caseId: 'C-2025-0008', ownerId: 'user-1', status: 'sent', clientInfo: { name: '송중기', phone: '010-8888-9999', residentId: '850919-1******', email: 'sjk@test.com', address: '서울 강동구' }, fees: { totalAttorneyFee: 3000000, serviceFee: 218400, stampFee: 32000, certFee: 4000, civilDeposit: 0, otherCosts: 0, creditorCount: 12, schedule:[] }, clauses: [], contractDate: '2025-07-28', attorneyName: '김리걸', handlerName: '김상담', createdDate: '2025-07-28', sentDate: '2025-07-28' },
    { id: 'cnt-9', caseId: 'C-2025-0009', ownerId: 'user-2', status: 'completed', clientInfo: { name: '손예진', phone: '010-1212-3434', residentId: '820110-2******', email: 'syj@test.com', address: '서울 강남구' }, fees: { totalAttorneyFee: 2100000, serviceFee: 218400, stampFee: 32000, certFee: 4000, civilDeposit: 0, otherCosts: 0, creditorCount: 4, schedule:[] }, clauses: [], contractDate: '2025-06-10', attorneyName: '김리걸', handlerName: '이전문', createdDate: '2025-06-10', sentDate: '2025-06-10', signedDate: '2025-06-11', completedDate: '2025-06-11' }
];
