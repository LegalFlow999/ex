
import { API_BASE_URL, USE_MOCK_DATA, MOCK_COMPUTE_RESPONSE, MOCK_CALL_LOGS, MOCK_CONSULTATION_HISTORY, MOCK_CALENDAR_EVENTS, MOCK_FEES, MOCK_CONTRACTS, MOCK_LEADS, MOCK_NOTIFICATIONS, MOCK_FORMS, DEFAULT_SETTINGS } from '../constants';
import { ComputeResponse, CallLog, IntakeData, AppSettings, ReportRequest, ReportResponse, ConsultationRecord, HistoryFilter, User, LoginRequest, SignupRequest, AuthResponse, FeeData, CaseAutomation, CalendarEvent, FeeInstallment, Contract, Lead, Notification, FormConfig, UserActivityStats, RegionKey, StatementPromptData, Top3Item, PreferredPlan, Alert, YearlyPolicy, LeadHistoryEvent, UserActivityDetail, DashboardClient, CorrectionOrder, CorrectionItem, ClientLoginRequest, ClientUser } from '../types';
import { calculateManAge, detectJurisdiction, formatKoreanCurrency, formatNumber } from '../utils';
import { GoogleGenAI, Type } from "@google/genai";

// --- Auth Services (Mock) ---

const MOCK_USERS_KEY = 'rehab_mock_users';

// --- Stateful Mock Data Helper Functions ---
const getMockCalendarEvents = (): CalendarEvent[] => {
  const stored = localStorage.getItem('mock_calendar_events');
  if (!stored) {
    localStorage.setItem('mock_calendar_events', JSON.stringify(MOCK_CALENDAR_EVENTS));
    return MOCK_CALENDAR_EVENTS;
  }
  return JSON.parse(stored);
};

const saveMockCalendarEvents = (events: CalendarEvent[]): void => {
  localStorage.setItem('mock_calendar_events', JSON.stringify(events));
};


const initializeMockUsers = () => {
  if (!localStorage.getItem(MOCK_USERS_KEY)) {
    const defaultAdmin: User = {
      id: 'admin-1',
      email: 'admin@rehab.com',
      name: '시스템 관리자',
      role: 'admin',
      status: 'approved',
      createdAt: new Date().toISOString()
    };
    const defaultOfficer: User = {
        id: 'officer-1',
        email: 'officer@rehab.com',
        name: '박보정',
        role: 'correction_officer',
        status: 'approved',
        createdAt: new Date().toISOString()
    };
    const user1: User = {
        id: 'user-1',
        email: 'kim@rehab.com',
        name: '김상담',
        role: 'user',
        status: 'approved',
        createdAt: new Date(Date.now() - 86400000 * 10).toISOString()
    };
    const user2: User = {
        id: 'user-2',
        email: 'lee@rehab.com',
        name: '이전문',
        role: 'user',
        status: 'approved',
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString()
    };
    localStorage.setItem(MOCK_USERS_KEY, JSON.stringify([defaultAdmin, defaultOfficer, user1, user2]));
  }
};

const getMockUsers = (): User[] => {
  initializeMockUsers();
  return JSON.parse(localStorage.getItem(MOCK_USERS_KEY) || '[]');
};

const getMockLeads = (): Lead[] => {
  const stored = localStorage.getItem('mock_leads');
  if (!stored) {
    localStorage.setItem('mock_leads', JSON.stringify(MOCK_LEADS));
    return MOCK_LEADS;
  }
  return JSON.parse(stored);
};

const getMockForms = (): FormConfig[] => {
  const stored = localStorage.getItem('mock_forms');
  if (!stored) {
    localStorage.setItem('mock_forms', JSON.stringify(MOCK_FORMS));
    return MOCK_FORMS;
  }
  return JSON.parse(stored);
};

export const getMockConsultationHistory = (): ConsultationRecord[] => {
  const stored = localStorage.getItem('mock_consultation_history');
  if (!stored) {
    localStorage.setItem('mock_consultation_history', JSON.stringify(MOCK_CONSULTATION_HISTORY));
    return MOCK_CONSULTATION_HISTORY;
  }
  return JSON.parse(stored);
};

export const saveMockConsultationHistory = (history: ConsultationRecord[]): void => {
  localStorage.setItem('mock_consultation_history', JSON.stringify(history));
};

const getCurrentUser = (): User | null => {
  const stored = localStorage.getItem('rehab_user');
  return stored ? JSON.parse(stored) : null;
};

export const loginUser = async (req: LoginRequest): Promise<AuthResponse> => {
  if (USE_MOCK_DATA) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const users = getMockUsers();
        const user = users.find(u => u.email === req.email);
        if (user && user.status === 'approved') {
          resolve({ success: true, user });
        } else {
          resolve({ success: false, message: '이메일 또는 비밀번호가 잘못되었습니다.' });
        }
      }, 500);
    });
  }
  return { success: false };
};

export const signupUser = async (req: SignupRequest): Promise<AuthResponse> => {
  if (USE_MOCK_DATA) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const users = getMockUsers();
        if (users.find(u => u.email === req.email)) {
          resolve({ success: false, message: '이미 존재하는 이메일입니다.' });
          return;
        }
        const newUser: User = {
          id: `user-${Date.now()}`,
          email: req.email,
          name: req.name,
          role: 'user',
          status: 'pending',
          createdAt: new Date().toISOString()
        };
        users.push(newUser);
        localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(users));
        resolve({ success: true, user: newUser });
      }, 500);
    });
  }
  return { success: false };
};

export const loginClient = async (req: ClientLoginRequest): Promise<AuthResponse> => {
    if (USE_MOCK_DATA) {
        return new Promise((resolve) => {
            setTimeout(() => {
                if (req.phone === '010-1234-5678' && req.password === '1234') {
                    resolve({ 
                        success: true, 
                        user: { 
                            caseId: 'C-2025-0001', 
                            phone: '010-1234-5678', 
                            name: '김철수', 
                            role: 'client' 
                        } 
                    });
                    return;
                }
                resolve({ success: false, message: '사건 정보 또는 비밀번호가 잘못되었습니다.' });
            }, 800);
        });
    }
    return { success: false };
};

export const fetchUsers = async (): Promise<User[]> => {
    if (USE_MOCK_DATA) {
        return new Promise(resolve => setTimeout(() => resolve(getMockUsers()), 300));
    }
    return [];
};

export const approveUser = (userId: string): boolean => {
  if (USE_MOCK_DATA) {
    const users = getMockUsers();
    const idx = users.findIndex(u => u.id === userId);
    if (idx !== -1) {
      users[idx].status = 'approved';
      localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(users));
      return true;
    }
  }
  return false;
};

export const deleteUser = (userId: string): boolean => {
  if (USE_MOCK_DATA) {
    const users = getMockUsers();
    const userToDelete = users.find(u => u.id === userId);
    if (!userToDelete || userToDelete.role === 'admin' || userToDelete.role === 'correction_officer') {
      return false;
    }
    const updatedUsers = users.filter(u => u.id !== userId);
    localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(updatedUsers));
    return true;
  }
  return false;
};

export const updateUserProfile = async (userId: string, data: Partial<User>): Promise<{ success: boolean, user?: User }> => {
  if (USE_MOCK_DATA) {
    const users = getMockUsers();
    const idx = users.findIndex(u => u.id === userId);
    if (idx >= 0) {
      users[idx] = { ...users[idx], ...data };
      localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(users));
      return { success: true, user: users[idx] };
    }
  }
  return { success: false };
};

export const changePassword = async (userId: string, currentPw: string, newPw: string): Promise<{ success: boolean, message?: string }> => {
  return new Promise(resolve => setTimeout(() => resolve({ success: true }), 800));
};

export const sendPasswordResetEmail = async (email: string): Promise<boolean> => {
  return new Promise(resolve => setTimeout(() => resolve(true), 1500));
};

export const fetchCaseData = async (id: string): Promise<ComputeResponse & { rawIntake: IntakeData | null }> => {
  if (USE_MOCK_DATA) {
    const caseStored = localStorage.getItem(`mock_case_${id}`);
    const baseResponse = caseStored ? JSON.parse(caseStored) : MOCK_COMPUTE_RESPONSE;
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ ...baseResponse, caseId: id, rawIntake: baseResponse.rawIntake || null });
      }, 500);
    });
  }
  return { ...MOCK_COMPUTE_RESPONSE, rawIntake: null };
};

export const fetchCallLogs = async (caseId: string): Promise<CallLog[]> => {
  if (USE_MOCK_DATA) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(MOCK_CALL_LOGS.filter(l => l.CaseID === caseId) as unknown as CallLog[]);
      }, 600);
    });
  }
  return []; 
};

export const fetchAllCallLogs = async (userId?: string): Promise<CallLog[]> => {
  if (USE_MOCK_DATA) {
    return new Promise((resolve) => {
      setTimeout(() => {
        let allLogs = [...MOCK_CALL_LOGS] as unknown as CallLog[];
        if (userId) {
            allLogs = allLogs.filter(log => log.ownerId === userId);
        }
        resolve(allLogs);
      }, 800);
    });
  }
  return [];
};

export const requestSummary = async (callId: string): Promise<{ callId: string, summary: string }> => {
  if (USE_MOCK_DATA) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ callId, summary: "새로운 요약이 생성되었습니다. (데모)\n주요 내용: 고객은 월 변제금 감액을 강력히 희망함.\n특이사항: 최근 대출 이력 있음." });
      }, 1500);
    });
  }
  return { callId, summary: "" };
};

export const fetchConsultationHistory = async (filter: HistoryFilter, userId?: string): Promise<ConsultationRecord[]> => {
    if (USE_MOCK_DATA) return new Promise(resolve => setTimeout(() => {
        let history = getMockConsultationHistory();
        if (userId) {
            history = history.filter(h => h.ownerId === userId);
        }
        resolve(history);
    }, 400));
    return [];
};

export const fetchLeads = async (): Promise<Lead[]> => {
    if (USE_MOCK_DATA) {
      return new Promise(resolve => setTimeout(() => resolve(getMockLeads()), 400));
    }
    return [];
};

export const fetchContracts = async (userId?: string): Promise<Contract[]> => {
    if (USE_MOCK_DATA) {
        const stored = localStorage.getItem('mock_contracts');
        let contracts: Contract[] = stored ? JSON.parse(stored) : MOCK_CONTRACTS;
        if (userId) {
            contracts = contracts.filter(c => c.ownerId === userId);
        }
        return contracts;
    }
    return [];
};

export const updateFeeStatus = async (caseId: string, installmentId: string, paymentAmount: number): Promise<boolean> => {
    if (USE_MOCK_DATA) {
        const stored = localStorage.getItem('mock_fees');
        let fees: FeeData[] = stored ? JSON.parse(stored) : MOCK_FEES;
        const feeIndex = fees.findIndex(f => f.caseId === caseId);
        if (feeIndex === -1) return false;
        const fee = fees[feeIndex];
        const inst = fee.installments.find(i => i.id === installmentId);
        if (!inst) return false;
        inst.paidAmount = (inst.paidAmount || 0) + paymentAmount;
        inst.isPaid = inst.paidAmount >= inst.amount;
        inst.paidDate = new Date().toISOString().split('T')[0];
        localStorage.setItem('mock_fees', JSON.stringify(fees));
        return true;
    }
    return true;
};

export const submitIntake = async (data: IntakeData, leadId?: string): Promise<{ success: boolean, caseId: string }> => {
    if (USE_MOCK_DATA) {
        const caseId = `C-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        localStorage.setItem(`mock_raw_intake_${caseId}`, JSON.stringify(data));
        return { success: true, caseId };
    }
    return { success: false, caseId: "" };
};

export const fetchFeeData = async (caseIdOrUserId?: string): Promise<FeeData[]> => {
    if (USE_MOCK_DATA) {
        return new Promise(resolve => {
            let data = MOCK_FEES;
            if (caseIdOrUserId === 'C-2025-0001') {
                data = [{
                    caseId: 'C-2025-0001',
                    ownerId: 'user-1',
                    ownerName: '김상담',
                    clientName: '김철수',
                    totalFee: 2500000,
                    paidAmount: 1500000,
                    remainingAmount: 1000000,
                    installments: [
                        { id: 'f1', dueDate: '2025-01-15', amount: 500000, isPaid: true, paidDate: '2025-01-14', paidAmount: 500000 },
                        { id: 'f2', dueDate: '2025-02-15', amount: 500000, isPaid: true, paidDate: '2025-02-10', paidAmount: 500000 },
                        { id: 'f3', dueDate: '2025-03-15', amount: 500000, isPaid: true, paidDate: '2025-03-12', paidAmount: 500000 },
                        { id: 'f4', dueDate: '2025-04-15', amount: 500000, isPaid: false, paidAmount: 0 },
                        { id: 'f5', dueDate: '2025-05-15', amount: 500000, isPaid: false, paidAmount: 0 },
                    ]
                }];
            }
            resolve(data);
        });
    }
    return [];
};

export const fetchCalendarEvents = async (userIdOrClientName?: string): Promise<CalendarEvent[]> => {
    if (USE_MOCK_DATA) {
        return new Promise(resolve => {
            setTimeout(() => {
                let events = getMockCalendarEvents();
                if (userIdOrClientName) {
                    if (userIdOrClientName.startsWith('user-')) {
                        events = events.filter(e => e.ownerId === userIdOrClientName);
                    } else {
                        events = events.filter(e => e.clientName === userIdOrClientName);
                    }
                }
                resolve(events);
            }, 300);
        });
    }
    return [];
};

export const generateClientReport = async (req: ReportRequest): Promise<ReportResponse> => {
    return new Promise(resolve => setTimeout(() => resolve({
        reportText: `${req.caseId} 사건에 대한 AI 정밀 분석 보고서입니다.\n\n[진행 요약]\n현재 서류 준비 단계이며, 최근 대출에 대한 소명 자료가 핵심입니다.\n\n[예상 변제금]\n월 평균 50~60만원 선으로 인가될 확률이 높습니다.`,
        generatedAt: new Date().toISOString()
    }), 1000));
};

export const fetchCorrectionOrder = async (caseId: string): Promise<CorrectionOrder | null> => {
  if (USE_MOCK_DATA) {
    const key = `mock_correction_${caseId}`;
    const stored = localStorage.getItem(key);
    if (stored) return JSON.parse(stored);
    if (caseId === 'C-2025-0001') {
        const mock: CorrectionOrder = {
            id: `corr-${caseId}`,
            caseId: caseId,
            receivedDate: '2025-03-10',
            dueDate: '2025-03-24',
            status: 'in_progress',
            items: [
                { id: 'itm-1', orderText: '신청인의 최근 1년 이내 금융거래내역 중 100만원 이상 인출금의 사용처를 상세히 소명하십시오.', responseText: '사업 운영비 및 미지급 급여로 사용하였습니다.', status: 'completed' },
                { id: 'itm-2', orderText: '배우자 소유 부동산의 등기사항전부증명서 및 시세 확인서를 제출하십시오.', responseText: '', status: 'pending' }
            ]
        };
        localStorage.setItem(key, JSON.stringify(mock));
        return mock;
    }
  }
  return null;
};

export const updateCorrectionItem = async (orderId: string, itemId: string, data: Partial<CorrectionItem>): Promise<boolean> => {
    if (USE_MOCK_DATA) {
        const caseId = orderId.split('-')[1];
        const key = `mock_correction_${caseId}`;
        const order = JSON.parse(localStorage.getItem(key) || '{}');
        if (order.items) {
            order.items = order.items.map((i: CorrectionItem) => i.id === itemId ? { ...i, ...data } : i);
            localStorage.setItem(key, JSON.stringify(order));
            return true;
        }
    }
    return false;
};

export const analyzeCorrectionOrder = async (base64ImageData: string, mimeType: string): Promise<any> => {
  if (USE_MOCK_DATA) {
      return new Promise(resolve => setTimeout(() => resolve({
          receivedDate: new Date().toISOString().split('T')[0],
          dueDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
          items: [
              { orderText: "최근 1년 이내 대출금 사용처를 소명하시오." },
              { orderText: "배우자의 재산 관련 세목별 과세증명서를 제출하시오." }
          ]
      }), 1500));
  }
  
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64ImageData } },
          { text: "이 법원 보정 권고 문서에서 '보정할 사항'들을 추출해줘. 각 항목의 내용만 배열로 반환해줘. 또한 문서의 송달일(받은날)과 제출 기한을 찾아줘." }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            receivedDate: { type: Type.STRING, description: "YYYY-MM-DD" },
            dueDate: { type: Type.STRING, description: "YYYY-MM-DD" },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  orderText: { type: Type.STRING }
                },
                required: ["orderText"]
              }
            }
          },
          required: ["receivedDate", "dueDate", "items"]
        }
      }
    });
    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error("Gemini Error:", error);
    throw error;
  }
};

export const fetchSettings = async (): Promise<AppSettings> => {
    if (USE_MOCK_DATA) {
        const stored = localStorage.getItem('rehab_app_settings');
        return Promise.resolve(stored ? JSON.parse(stored) : DEFAULT_SETTINGS);
    }
    return DEFAULT_SETTINGS;
};

export const updateSettings = async (settings: AppSettings): Promise<boolean> => {
    if(USE_MOCK_DATA) {
        localStorage.setItem('rehab_app_settings', JSON.stringify(settings));
        return Promise.resolve(true);
    }
    return true;
};

export const fetchMyClients = async (userId: string): Promise<DashboardClient[]> => {
    return MOCK_CONSULTATION_HISTORY.map(c => ({
        caseId: c.caseId,
        clientName: c.clientName,
        phone: c.phone,
        debtAmount: c.debtAmount,
        consultDate: c.consultDate,
        status: c.status,
        ownerId: c.ownerId,
        ownerName: c.ownerName
    }));
};

export const updateCaseStatus = async (caseId: string, status: string): Promise<boolean> => {
    if (USE_MOCK_DATA) {
        const caseKey = `mock_case_${caseId}`;
        const caseData = JSON.parse(localStorage.getItem(caseKey) || '{}');
        if (caseData.caseId) {
            caseData.status = status;
            localStorage.setItem(caseKey, JSON.stringify(caseData));
            return true;
        }
    }
    return false;
};

export const fetchSingleUserActivityStats = async (userId: string, month?: string): Promise<UserActivityStats | null> => {
    return new Promise(resolve => setTimeout(() => {
        resolve({
            userId,
            userName: '김상담',
            assignedLeads: 45,
            consultations: 38,
            contracts: 12,
            totalFeeContracted: 26400000,
            totalFeeCollected: 12500000,
            conversionRate: 84.4,
            contractRate: 31.5,
            callStats: { totalCalls: 156, totalDurationMinutes: 780, avgDurationMinutes: 5 },
            lastActive: new Date().toISOString()
        });
    }, 500));
};

export const fetchUserActivityStats = async (period?: string): Promise<UserActivityStats[]> => {
    return new Promise(resolve => setTimeout(() => resolve([]), 500));
};

export const fetchUserActivityDetail = async (userId: string, period?: string): Promise<UserActivityDetail | null> => {
    return null;
};

export const assignLead = async (l:string, u:string, n:string) => true;
export const registerCaseAutomation = async (n:string, c:string) => true;
export const fetchNotifications = async () => MOCK_NOTIFICATIONS;
export const markNotificationRead = async (id:string) => true;
export const requestCourtFiling = async (id:string, n:string) => true;
export const fetchContractByCaseId = async (id:string) => MOCK_CONTRACTS[0];
export const createContract = async (c:any) => c;
export const fetchRawIntake = async (id:string) => MOCK_COMPUTE_RESPONSE.rawIntake;
export const generateStatement = async (p:any) => "AI 진술서 초안입니다.";
export const generateFinalDocument = async (c:any, n:string) => "법원 제출용 문서 내용입니다.";
export const updateIntake = async (id:string, d:any) => ({success: true, caseId: id});
export const fetchCreditors = async () => [];
export const addCreditor = async (c:any) => c;
export const updateCreditor = async (c:any) => c;
export const deleteCreditor = async (id:string) => true;
export const bulkAddCreditors = async (l:any) => l;
export const uploadLeads = async (l:any) => l.length;
export const uploadLeadsFromImage = async (b:string, m:string) => 1;
export const fetchForms = async () => [];
export const createForm = async (f:any) => true;
export const updateForm = async (id:string, f:any) => true;
export const getFormConfig = async (id:string) => null;
export const incrementFormView = async (id:string) => {};
export const createLead = async (l:any) => true;

export const createCalendarEvent = async (e: CalendarEvent): Promise<boolean> => {
    if (USE_MOCK_DATA) {
        const events = getMockCalendarEvents();
        events.push({ ...e, id: `evt-${Date.now()}` });
        saveMockCalendarEvents(events);
        return true;
    }
    return false;
};

export const deleteCalendarEvent = async (id: string): Promise<boolean> => {
    if (USE_MOCK_DATA) {
        let events = getMockCalendarEvents();
        events = events.filter(e => e.id !== id);
        saveMockCalendarEvents(events);
        return true;
    }
    return false;
};
