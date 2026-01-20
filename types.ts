
export type TransactionType = 'income' | 'expense';

// Added ReportPeriod type used in App.tsx
export type ReportPeriod = 'month' | 'year' | 'all';

export interface Transaction {
  id: string;
  date: string;
  type: TransactionType;
  category: string;
  subCategory: string;
  amount: number;
  member: string;
  note: string;
  familyId: string;
  timestamp: number;
  happinessLevel?: number;
}

export interface Summary {
  income: number;
  expense: number;
  balance: number;
}

export interface InsightTip {
  type: 'success' | 'warning' | 'danger' | 'info';
  text: string;
  title: string;
}

export interface OCRResult {
  amount: number;
  date: string;
  category: string;
  subCategory: string;
  note: string;
  confidence: number;
}