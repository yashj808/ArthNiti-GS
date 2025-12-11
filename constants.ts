import { BorrowerProfile, Transaction, LoanOffer } from './types';

export const MOCK_TRANSACTIONS: Transaction[] = [
  { id: 't1', date: '2023-10-01', amount: 15000, type: 'CREDIT', category: 'Salary', merchant: 'Local Construction Co' },
  { id: 't2', date: '2023-10-02', amount: 500, type: 'DEBIT', category: 'Utilities', merchant: 'MSEB Electricity' },
  { id: 't3', date: '2023-10-05', amount: 2000, type: 'DEBIT', category: 'Grocery', merchant: 'Kirana Store' },
  { id: 't4', date: '2023-10-10', amount: 200, type: 'DEBIT', category: 'UPI', merchant: 'Chai Stall' },
  { id: 't5', date: '2023-10-15', amount: 5000, type: 'CREDIT', category: 'Freelance', merchant: 'Farm Labor' },
  { id: 't6', date: '2023-10-20', amount: 300, type: 'DEBIT', category: 'Recharge', merchant: 'Jio Mobile' },
];

export const MOCK_BORROWER: BorrowerProfile = {
  id: 'b1',
  name: 'Rajesh Kumar',
  phone: '+91 98765 43210',
  location: 'Pune, Maharashtra',
  workType: 'Gig Worker (Delivery Partner)',
  documents: [
    { type: 'Aadhaar Card', status: 'VERIFIED', verificationDate: '2023-09-15' },
    { type: 'PAN Card', status: 'VERIFIED', verificationDate: '2023-09-15' },
    { type: 'Bank Statement (via AA)', status: 'VERIFIED', verificationDate: '2023-10-25' }
  ],
  language: 'hi',
  consentGiven: false,
  transactions: MOCK_TRANSACTIONS
};

export const MOCK_OFFERS: LoanOffer[] = [
  { id: 'l1', lenderName: 'Gramin Bank', amount: 50000, interestRate: 12.5, tenureMonths: 12, probability: 'HIGH' },
  { id: 'l2', lenderName: 'Trust FinCorp', amount: 100000, interestRate: 14.0, tenureMonths: 24, probability: 'MEDIUM' },
  { id: 'l3', lenderName: 'MicroCredit Ltd', amount: 25000, interestRate: 18.0, tenureMonths: 6, probability: 'HIGH' },
];

export const LANGUAGES = [
  { code: 'en', name: 'English', voice: 'Kore' }, // Using standard Gemini voices
  { code: 'hi', name: 'Hindi', voice: 'Puck' },   // Mapping for demo purposes
  { code: 'mr', name: 'Marathi', voice: 'Fenrir' } // Mapping for demo purposes
];
