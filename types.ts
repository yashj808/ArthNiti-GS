export enum UserRole {
  BORROWER = 'BORROWER',
  LENDER = 'LENDER',
  ADMIN = 'ADMIN'
}

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  type: 'CREDIT' | 'DEBIT';
  category: string;
  merchant?: string;
}

export interface BorrowerDocument {
  type: string;
  status: 'VERIFIED' | 'PENDING' | 'FAILED';
  verificationDate?: string;
}

export interface BorrowerProfile {
  id: string;
  name: string;
  phone: string;
  location?: string;
  workType?: string; // e.g., 'Gig Worker', 'Small Business Owner'
  documents?: BorrowerDocument[];
  language: string; // 'en', 'hi', 'mr'
  consentGiven: boolean;
  mtsScore?: number; // 300-900
  transactions: Transaction[];
}

export interface LoanOffer {
  id: string;
  lenderName: string;
  amount: number;
  interestRate: number;
  tenureMonths: number;
  probability: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface LoanApplication {
  id: string;
  borrowerId: string;
  borrowerName: string;
  offer: LoanOffer;
  status: 'PENDING_LENDER_ACTION' | 'APPROVED' | 'REJECTED';
  appliedAt: string;
  emiAmount: number;
}

export interface AnalysisResult {
  explanation: string;
  strengths: string[];
  weaknesses: string[];
}

// Agent Output Types
export interface OnboardingResult {
  kycStatus: 'VERIFIED' | 'PENDING' | 'FAILED';
  dataGaps: string[];
}

export interface VerificationResult {
  isIncomeVerified: boolean;
  confidenceScore: number; // 0-100
  anomalies: string[];
}

export interface BehaviouralResult {
  incomeStability: 'HIGH' | 'MEDIUM' | 'LOW';
  seasonalityCheck: string;
  predictedDailyEarning: number;
}

export interface MTSResult {
  score: number;
  riskTier: 'PRIME' | 'NEAR_PRIME' | 'SUB_PRIME';
  explanation: string;
}

export interface InsuranceRecommendation {
  planName: string;
  coverageType: string;
  reason: string;
  estimatedPremium: number;
}

export interface RecoveryAlert {
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  nudgeMessage: string;
  restructuringRecommended: boolean;
}
