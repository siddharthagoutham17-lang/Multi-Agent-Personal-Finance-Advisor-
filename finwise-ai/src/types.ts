export interface UserProfile {
  id: string;
  age: number;
  monthlyIncome: number;
  occupation: string;
  currentSavings: number;
  financialGoal: 'Save Money' | 'Buy a Vehicle' | 'Buy a House' | 'Emergency Fund' | 'Retirement' | 'Wealth Building';
  currency: string; // e.g. "₹"
  isOnboarded: boolean;
}

export type ExpenseCategory =
  | 'Food'
  | 'Travel'
  | 'Shopping'
  | 'Bills'
  | 'Rent'
  | 'Entertainment'
  | 'Healthcare'
  | 'Education'
  | 'Investments'
  | 'Savings'
  | 'Other';

export interface Expense {
  id: string;
  userId: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
  date: string; // YYYY-MM-DD
  isAIAutomated?: boolean;
  paymentMethod: string; // e.g. "UPI", "Card", "Cash", "Bank Transfer"
}

export interface Income {
  id: string;
  userId: string;
  amount: number;
  source: string;
  description: string;
  date: string; // YYYY-MM-DD
}

export interface Budget {
  id: string;
  userId: string;
  category: ExpenseCategory;
  limit: number;
  spent: number;
  month: string; // YYYY-MM
}

export interface SavingsGoal {
  id: string;
  userId: string;
  title: 'Bike' | 'Car' | 'House' | 'Vacation' | 'Emergency Fund' | 'Higher Education' | 'Retirement' | 'Other';
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD
  estimatedCompletionDate?: string; // YYYY-MM-DD
}

export type RiskLevel = 'Conservative' | 'Moderate' | 'Aggressive';

export type InvestmentType =
  | 'FD'
  | 'RD'
  | 'Mutual Funds'
  | 'Index Funds'
  | 'Gold'
  | 'Stocks'
  | 'Government Bonds';

export interface InvestmentAsset {
  id: string;
  userId: string;
  type: InvestmentType;
  riskLevel: RiskLevel;
  expectedReturns: string; // e.g., "6-8%", "12-15%"
  amount: number;
  allocationPercent: number;
  suitability: string;
  description: string;
}

export interface ChatMessage {
  id: string;
  userId: string;
  sender: 'user' | 'assistant';
  agentType?: 'Coach' | 'Analyzer' | 'Planner' | 'Investment' | 'Goal';
  text: string;
  timestamp: string;
}

export interface FinancialInsight {
  id: string;
  title: string;
  description: string;
  type: 'info' | 'success' | 'warning' | 'danger';
  icon: string; // Lucide icon name
  agentCreator: string; // e.g. "Expense Analysis Agent"
}

export interface SmartAlert {
  id: string;
  title: string;
  description: string;
  type: 'critical' | 'alert' | 'reminder';
  date: string;
  isRead: boolean;
}

export interface MonthlyReport {
  id: string;
  userId: string;
  month: string; // YYYY-MM
  incomeSummary: number;
  expenseSummary: number;
  savingsSummary: number;
  budgetPerformance: {
    category: ExpenseCategory;
    limit: number;
    spent: number;
    status: 'Healthy' | 'Near Limit' | 'Over Budget';
  }[];
  aiAgentRecommendations: string;
  generatedAt: string;
}
