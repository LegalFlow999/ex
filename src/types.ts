
export interface BaseInfo {
  disposable: number;
  living: number;
  debtTotal: number;
  liq: number;
}

export interface ClientSummary {
  name: string; // New: Client Name
  age: number;  // New: Client Age
  monthlyIncome: number;
  dependents: number;
  court: string;
  residence: string;
  caseNumber?: string;
}

export interface CalculationRow {
  m: number;
  monthly: number;
  total: number;
  needCutPct: number;
  mode: string;
}

export interface Top3Item {
  label?: string;
  m: number;
  monthly: number;
  total: number;
  needCutPct: number;
  mode: string;
  limits?: string;
  why?: string;
}

export interface Alert {
  type: string;
  message: string;
  severity: 'info' | 'warn' | 'error';
}

export interface PreferredPlan {
  m: number;
  monthly: number;
  total: number;
  mode: string;
  why?: string;
}

// Changed to string to allow dynamic configuration from settings
export type CaseStatus = string;

export interface ComputeResponse {
  caseId: string;
  ownerId: string;
  status: CaseStatus;
  client: ClientSummary;
  base: BaseInfo;
  allow2435: boolean;
  rows: CalculationRow[];
  top3: Top3Item[];
  preferred: PreferredPlan | null;
  alerts: Alert[];
  contractId?: string; // Linked Contract ID
  rawIntake?: IntakeData | null;
  /**
   * Added portalPassword to support client access.
   */
  portalPassword?: string; // For Client Access
}

export interface CallLog {
  CallID: string;
  CaseID: string;
  ownerId?: string;
  ownerName?: string;
  PhoneNumber: string;
  FileName: string;
  Type: 'audio' | 'text' | 'other';
  UploadTime: string;
  TextLink: string;
  AudioLink: string;
  Summary: string;
  Status: 'READY' | 'TO_SUMMARIZE' | 'DONE';
}

export interface ApiError {
  error: string;
}

// --- Auth & User Types ---

/**
 * Fix: Added 'client' to UserRole to support client portal user roles and avoid type mismatch in AuthResponse.
 */
export type UserRole = 'admin' | 'sub_admin' | 'user' | 'correction_officer' | 'client';
export type UserStatus = 'pending' | 'approved' | 'rejected';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  profileImage?: string; 
  googleDriveAccount?: string;
}

/**
 * Fix: Added ClientUser interface for 의뢰인 (Client) portal authentication.
 */
export interface ClientUser {
    caseId: string;
    phone: string;
    name: string;
    role: 'client';
}

export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * Fix: Added ClientLoginRequest for portal login logic in api.ts.
 */
export interface ClientLoginRequest {
    phone: string;
    password: string;
}

export interface SignupRequest {
  email: string;
  password: string;
  name: string;
}

/**
 * Fix: Updated AuthResponse to support ClientUser.
 */
export interface AuthResponse {
  success: boolean;
  user?: User | ClientUser;
  token?: string;
  message?: string;
}

// --- Intake Form Types ---

export type CaseType = string;
export type AssetOwner = 'self' | 'spouse';
export type AssetType = 
  | 'deposit' 
  | 'realestate' 
  | 'realestate_general'
  | 'vehicle' 
  | 'land' 
  | 'savings' 
  | 'stock' 
  | 'business_vehicle'
  | 'license' 
  | 'insurance'
  | 'severance'
  | 'other'
  | 'business_deposit'
  | 'business_premium'
  | 'business_assets'
  | 'business_receivables';
export type DebtType = 'unsecured' | 'secured' | 'tax';
export type IncomeType = 'worker' | 'worker_no_ins' | 'freelancer' | 'business' | 'unemployed';
export type PayType = 'bank' | 'cash' | 'crypto';

export interface Creditor {
  id: string;
  name: string;
  postalCode: string;
  address: string;
  jurisdictionAddress?: string;
  phone: string;
  fax: string;
}

export interface DebtItem {
  id?: string;
  creditor: string;
  principal: number;
  interest: number;
  type: DebtType;
  isGamblingOrLuxury: boolean;
  isRecent: boolean;
}

export interface AssetDetail {
  id?: string;
  owner: AssetOwner;
  type: AssetType;
  description: string;
  marketValue: number;
  loanBalance: number;
  hasPledge: boolean;
  isExempt: boolean;
}

export interface BusinessInfo {
  periodMonths: number;
  deposit: number;
  rent: number;
  facilityCost: number;
}

export interface IncomeSource {
  id: string;
  type: IncomeType;
  amount: number; // Monthly net income
  tenureYears?: number;
  payType?: PayType;
  businessInfo?: BusinessInfo;
}

export interface SpecialCircumstances {
  singleParent: boolean;
  basicLivelihood: boolean;
  rentFraud: boolean;
  severeDisability: boolean;
}

export interface ExtraLivingCost {
  utilities: number;
  education: number;
  specialEducation: number;
  medical: number;
  other: number;
  highIncomeExtraLimit?: number;
}

export interface PrevHistory {
  exists: boolean;
  caseNumber?: string;
  dischargeYear?: string;
}

export interface FeeLoanInfo {
  useFeeLoan: boolean;
  amount: number;
  term: number;
  contractDate: string;
  firstRepaymentDate: string;
  interestRate: number;
}

export interface ConsultationLog {
  id: string;
  date: string;
  consultantId: string;
  consultantName: string;
  content: string;
}

export interface IntakeData {
  ownerId?: string;
  clientName: string;
  phoneNumber: string;
  birthDate: string; // YYYY-MM-DD
  consultDate: string;
  applyYear?: number;
  dbVendor: string;
  /**
   * Added portalPassword to IntakeData.
   */
  portalPassword?: string; // New field
  
  prevHistory: PrevHistory;

  caseNumber?: string;
  caseType: CaseType;
  residence: string;
  workplace: string;
  selectedCourt: string;
  
  maritalStatus: 'single' | 'married' | 'divorced' | 'divorced_sending' | 'divorced_receiving';
  childSupportCost?: number; 
  minorChildren: number;
  minorChildrenFullRecognition: boolean;
  
  adultChildrenCount?: number;
  adultChildrenDetails?: { birthDate: string }[];

  otherDependents: number;
  
  incomeSources: IncomeSource[];
  
  monthlyLivingCost: number;
  monthlyRent: number;
  monthlyInsurance: number;
  extraLivingCost: ExtraLivingCost;

  specialCircumstances: SpecialCircumstances;

  assets: AssetDetail[];
  debts: DebtItem[];
  consultationLogs: ConsultationLog[];
  notes?: string; // For backward compatibility with old mock data
  
  feeTotal?: number;
  feeInstallments?: number;
  feeStartDate?: string;
  feeLoanInfo?: FeeLoanInfo;
}

// --- Calendar Types ---
export interface CalendarEvent {
  id: string;
  ownerId?: string;
  ownerName?: string;
  title: string;
  date: string;
  time?: string;
  type: 'consult' | 'payment' | 'call' | 'deadline' | 'court'; 
  clientName: string;
  status: 'pending' | 'done' | 'overdue';
}

// --- Settings & Policy Types ---

export interface MedianIncomeTable {
  values: Record<number, number>; 
  incrementOver7: number;
}

export interface LeibnizTable {
  m24: number;
  m36: number;
  m48: number;
  m60: number;
}

export interface GlobalPolicy {
  pminThreshold: number; 
  pminRateBelow: number; 
  pminRateAbove: number; 
  pminFixedAbove: number; 
  overpaymentWarnRatio: number; 
  insuranceWarnRatio: number; 
  reduceMax36: number; 
  reduceMax60: number; 
}

export interface AiFeatureConfig {
    model: string;
    prompt: string;
}

export interface AiSettings {
    reportGenerator: AiFeatureConfig & {
        defaultTone: 'formal' | 'friendly' | 'analytical';
        defaultLength: 'short' | 'medium' | 'detailed';
    };
    statementGenerator: AiFeatureConfig;
    imageLeadExtractor: AiFeatureConfig;
    callSummarizer: AiFeatureConfig;
}

export type RegionKey = 'Seoul' | 'Overcrowded' | 'Metro' | 'Others';

export interface CourtRegionMapItem {
  keyword: string;
  court: string;
  region: RegionKey;
}

export interface DepositRule {
  limit: number;
  deduct: number;
}

export interface AssetExemptionRules {
  deposit: number;
  insurance: number;
}

export interface EducationCostRules {
  additionalLimit: number;
  includedInMedian: number;
  totalLimit: number;
}

export interface MedicalCostInclusion {
  [householdSize: number]: number;
}

export interface AdultChildDependentCriteria {
  minAge: number;
  maxAge: number;
  incomeLimit: number; // 소득금액 합계액
  grossIncomeLimit: number; // 총급여액
}

export interface HousingCostRule {
  additionalLimit: number;
  includedInMedian: number;
  totalLimit: number;
}

export interface YearlyPolicy {
  medianIncome: MedianIncomeTable;
  depositRules: Record<RegionKey, DepositRule>;
  housingCostLimits: Record<RegionKey, Record<number, HousingCostRule>>;
  assetExemptions: AssetExemptionRules;
  educationCost: EducationCostRules;
  specialEducationCost: EducationCostRules;
  medicalCostIncludedInMedian: MedicalCostInclusion;
  highIncomeEarnerMultiplier: number;
  highIncomeRepaymentRateThreshold: number;
  adultChildDependentCriteria: AdultChildDependentCriteria;
}

export interface CourtConfig {
  description: string;
  includeSpouseProperty: boolean;
  includeCryptoStock: boolean;
  allow24Month: boolean;
  allowAdditionalLivingCost: boolean;
  allowOtherLivingCost: boolean;
}

// Permission Types
export type PermissionKey = 
  | 'manage_users'        // 사용자 관리 (승인/탈퇴)
  | 'access_settings'     // 환경 설정 접근
  | 'view_all_leads'      // 모든 영업 DB/고객 조회
  | 'assign_leads'        // 영업 DB 배정 권한
  | 'delete_data'         // 데이터 삭제 권한
  | 'export_data'         // 엑셀/데이터 내보내기
  | 'manage_contracts'    // 계약서 관리
  | 'manage_fees';        // 수임료 관리

export interface PermissionConfig {
  [role: string]: Record<PermissionKey, boolean>;
}

// NEW: Status Configuration Types
export interface StatusItem {
  key: string;
  label: string;
  color: string; // Tailwind color class (e.g., 'bg-blue-500')
}

export interface StatusConfig {
  preContract: StatusItem[];
  postContract: StatusItem[];
}

export interface AppSettings {
  activeVersion: string; 
  leibniz: LeibnizTable;
  policy: GlobalPolicy;
  aiConfig: AiSettings;
  companyLogo?: string;
  dbVendors: string[];
  caseTypes: { key: string; label: string; }[];
  courtRegionMap: CourtRegionMapItem[]; 
  courtConfigs: Record<string, CourtConfig>;
  yearlyPolicies: Record<number, YearlyPolicy>;
  permissions: PermissionConfig;
  statusConfig: StatusConfig;
}

// --- AI Report Types ---
export interface ReportRequest {
  caseId: string;
  options?: {
    includeFinancials: boolean;
    tone: string;
  };
}

export interface ReportResponse {
  reportText: string;
  generatedAt: string;
}

export interface StatementPromptData {
  caseId: string;
  debtReason: string;
  background: string;
}

// --- Consultation History Types ---
export interface ConsultationRecord {
  id: string;
  ownerId: string;
  ownerName: string;
  caseId: string;
  clientName: string;
  phone: string;
  consultDate: string;
  caseType: string;
  status: string; // Changed to string for dynamic statuses
  debtAmount: number;
  notes: string;
}

export interface HistoryFilter {
  query: string;
  status: string;
  dateRange: string;
}

// --- Fee Management Types ---
export interface FeeInstallment {
  id: string;
  dueDate: string;
  amount: number; // Planned amount
  paidAmount?: number; // Actual paid amount
  isPaid: boolean;
  paidDate?: string;
}

export interface FeeData {
  caseId: string;
  ownerId: string;
  ownerName: string;
  clientName: string;
  totalFee: number;
  paidAmount: number;
  remainingAmount: number;
  installments: FeeInstallment[];
}

// --- Case Automation Types ---
export interface CaseAutomation {
  caseNumber: string;
  court: string;
  clientName: string;
  lastUpdated: string;
  eventsGenerated: boolean;
}

// --- Contract Types ---
export type ContractStatus = 'draft' | 'sent' | 'viewed' | 'signed' | 'completed' | 'canceled';
export type FeeItemType = 'service' | 'retainer' | 'installment' | 'success';

export interface ContractFeeItem {
  id: string;
  type: FeeItemType;
  date: string;
  amount: number;
}

export type SuccessFeeCondition = 'commencement' | 'percent' | 'other';

export interface SuccessFee {
  condition: SuccessFeeCondition;
  amount: number;
  percentValue?: number;
  otherText?: string;
}

export interface BankAccount {
  bank: string;
  accountNumber: string;
  holder: string;
}

export interface ContractFees {
  totalAttorneyFee: number;
  serviceFee: number;
  stampFee: number;
  certFee: number;
  civilDeposit: number;
  otherCosts: number;
  creditorCount: number;
  schedule: ContractFeeItem[];
  successFee?: SuccessFee;
  attorneyAccount?: BankAccount;
  serviceFeeAccount?: BankAccount;
}

export interface ContractClause {
  id: string;
  content: string;
}

export interface ContractClientInfo {
  name: string;
  phone: string;
  residentId: string;
  email: string;
  address: string;
}

/**
 * Added ContractAttachment interface for contract document management.
 */
export interface ContractAttachment {
  id: string;
  name: string;
  url: string; 
  uploadedAt: string;
}

export interface Contract {
  id: string;
  caseId: string;
  ownerId?: string;
  status: ContractStatus;
  clientInfo: ContractClientInfo;
  fees: ContractFees;
  clauses: ContractClause[];
  contractDate: string;
  attorneyName: string;
  handlerName: string;
  createdDate: string;
  sentDate?: string;
  signedDate?: string;
  completedDate?: string;
  fileUrl?: string;
  /**
   * Added attachments property to Contract.
   */
  attachments?: ContractAttachment[];
}

// --- Lead Management Types ---
export type LeadStatus = string; // Changed to string for dynamic statuses
export type LeadSource = 'manual' | 'excel' | 'landing_page';

export interface LeadHistoryEvent {
  action: '생성' | '배정' | '재배정';
  timestamp: string;
  actorName: string;
  notes: string; // e.g., "-> 김상담" or "(김상담 -> 이전문)"
}

export interface Lead {
  id: string;
  source: LeadSource;
  status: LeadStatus;
  assigneeId?: string;
  assigneeName?: string;
  clientName: string;
  phone: string;
  estimatedDebt?: number;
  estimatedIncome?: number;
  region?: string;
  createdAt: string;
  notes?: string;
  formId?: string;
  history: LeadHistoryEvent[];
  relatedCaseId?: string; // New: Link to created Case ID
}

export interface Notification {
  id: string;
  userId: string;
  message: string;
  read: boolean;
  createdAt: string;
  link?: string; // New: Link to related page
}

// --- Form Builder Types ---
export type FormFieldType = 'text' | 'number' | 'tel' | 'select' | 'textarea' | 'radio' | 'checkbox' | 'email';
export type LeadFieldMapping = 'clientName' | 'phone' | 'estimatedDebt' | 'estimatedIncome' | 'notes' | 'region';

export interface FormField {
  id: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  placeholder?: string;
  options?: string[];
  mapping: LeadFieldMapping;
  width?: 'full' | 'half';
}

export interface ConsentItem {
  active: boolean;
  required: boolean;
  label: string;
  text: string;
}

export interface LandingPageConsents {
  terms: ConsentItem;
  privacy: ConsentItem;
  marketing: ConsentItem;
  thirdParty: ConsentItem;
}

export type LandingComponent = 'hero' | 'features' | 'details' | 'form';

export interface LandingPageDesign {
  heroImage?: string;
  heroTitle: string;
  heroSubtitle: string;
  themeColor: string;
  features: { icon: string; title: string; desc: string }[];
  detailImages?: string[];
  detailText?: string;
  consents?: LandingPageConsents;
  formStyle?: 'static' | 'layer' | 'floating';
  floatingButtonText?: string;
  pixels?: {
    facebook?: string;
    google?: string;
    kakao?: string;
    tiktok?: string;
  };
  heroTitleStyle?: {
    fontSize?: string;
    textAlign?: 'left' | 'center' | 'right';
    color?: string;
    fontWeight?: string;
  };
  heroSubtitleStyle?: {
    fontSize?: string;
    textAlign?: 'left' | 'center' | 'right';
    color?: string;
    fontWeight?: string;
  };
  featuresLayout?: 'vertical' | 'horizontal' | 'grid' | 'list';
  componentOrder?: LandingComponent[];
  heroAlignment?: 'text-left' | 'text-center' | 'text-right';
  heroSize?: string;
  
  formInputStyle?: 'box' | 'underline' | 'filled';
  formLabelStyle?: 'top' | 'inside';
  formBorderRadius?: 'none' | 'sm' | 'md' | 'lg' | 'full';
  submitButtonText?: string;
  submitButtonColor?: string;
  submitButtonTextColor?: string;
}

export interface LandingPageStats {
  views: number;
  conversions: number;
}

export interface FormConfig {
  id: string;
  title: string;
  description: string;
  fields: FormField[];
  isActive: boolean;
  createdAt: string;
  design?: LandingPageDesign;
  stats?: LandingPageStats;
}

// --- Activity Monitoring Types ---
export interface CallStats {
  totalCalls: number;
  totalDurationMinutes: number;
  avgDurationMinutes: number;
}

export interface UserActivityStats {
  userId: string;
  userName: string;
  assignedLeads: number;
  consultations: number;
  contracts: number;
  totalFeeContracted: number;
  totalFeeCollected: number;
  conversionRate: number;
  contractRate: number;
  callStats: CallStats;
  lastActive: string;
}

export interface UserActivityDetail {
  user: User;
  stats: UserActivityStats;
  assignedLeads: Lead[];
  consultations: ConsultationRecord[];
  contracts: Contract[];
  feeData: FeeData[];
  callLogs: CallLog[];
}

// New type for dashboard client list
export interface DashboardClient {
    caseId: string;
    clientName: string;
    phone: string; // Added phone
    debtAmount?: number; // Added debtAmount
    consultDate: string;
    status: string; // Changed to string
    contractStatus?: ContractStatus;
    ownerId?: string;
    ownerName?: string;
    portalPassword?: string; // New field
}

// NEW: Debt Certificate Management Types
export type DebtCertificateStatus = 'not_requested' | 'requested' | 'completed' | 'problem';

export interface DebtCertificateSpecialNotes {
  isOverdue: boolean; // 이자 3회 미납
  isSold: boolean; // 채권 매각
  noDebt: boolean; // 채무 없음
  hasGuarantor: boolean; // 보증인 있음
}

export interface DebtCertificateRecord {
  status: DebtCertificateStatus;
  notes: string;
  specialNotes: DebtCertificateSpecialNotes;
}

export type DebtCertificateStore = Record<string, DebtCertificateRecord>; // Key is creditor name

// NEW: Correction (Bojeong) Management Types
export interface CorrectionItem {
  id: string;
  orderText: string; // 법원 보정 명령 내용
  responseText: string; // 소명 내용
  status: 'pending' | 'drafting' | 'completed';
  attachedFiles?: string[]; // File names
}

export interface CorrectionOrder {
  id: string;
  caseId: string;
  courtDocUrl?: string; // Original court order PDF
  receivedDate: string;
  dueDate: string;
  items: CorrectionItem[];
  status: 'new' | 'in_progress' | 'submitted';
  submissionDate?: string;
}
