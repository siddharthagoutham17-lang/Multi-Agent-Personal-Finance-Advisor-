import fs from 'fs';
import path from 'path';
import {
  UserProfile,
  Expense,
  Income,
  Budget,
  SavingsGoal,
  InvestmentAsset,
  ChatMessage,
  SmartAlert,
  MonthlyReport,
  FinancialInsight
} from '../src/types';

const DB_FILE = path.join(process.cwd(), 'server', 'db.json');

// Ensure parent directory exists
const dbDir = path.dirname(DB_FILE);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

interface DatabaseSchema {
  users: Record<string, UserProfile>;
  expenses: Record<string, Expense[]>;
  income: Record<string, Income[]>;
  budgets: Record<string, Budget[]>;
  goals: Record<string, SavingsGoal[]>;
  investments: Record<string, InvestmentAsset[]>;
  chats: Record<string, ChatMessage[]>;
  alerts: Record<string, SmartAlert[]>;
  reports: Record<string, MonthlyReport[]>;
}

const emptyDatabase: DatabaseSchema = {
  users: {},
  expenses: {},
  income: {},
  budgets: {},
  goals: {},
  investments: {},
  chats: {},
  alerts: {},
  reports: {}
};

// Static helper to load/save JSON
function loadDb(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Failed to parse database file. Resetting.', err);
  }
  return { ...emptyDatabase };
}

function saveDb(db: DatabaseSchema) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to write database file', err);
  }
}

export const dbService = {
  // Setup Demo account
  setupDemoUser(userId: string): UserProfile {
    const db = loadDb();

    const profile: UserProfile = {
      id: userId,
      age: 26,
      monthlyIncome: 75000,
      occupation: 'Software Engineer',
      currentSavings: 40000,
      financialGoal: 'Buy a Vehicle',
      currency: '₹',
      isOnboarded: true
    };

    db.users[userId] = profile;

    db.expenses[userId] = [
      { id: 'exp_1', userId, amount: 2500, category: 'Food', description: 'Gourmet Dinner with friends', date: '2026-06-01', isAIAutomated: true, paymentMethod: 'UPI' },
      { id: 'exp_2', userId, amount: 3500, category: 'Food', description: 'Zomato & Swiggy online deliveries', date: '2026-06-02', isAIAutomated: true, paymentMethod: 'UPI' },
      { id: 'exp_3', userId, amount: 800, category: 'Travel', description: 'Uber rides', date: '2026-06-03', isAIAutomated: false, paymentMethod: 'Card' },
      { id: 'exp_4', userId, amount: 1500, category: 'Travel', description: 'Petrol filling', date: '2026-06-01', isAIAutomated: false, paymentMethod: 'Cash' },
      { id: 'exp_5', userId, amount: 7200, category: 'Shopping', description: 'Premium noise-cancelling headphones', date: '2026-05-28', isAIAutomated: true, paymentMethod: 'Card' },
      { id: 'exp_6', userId, amount: 15000, category: 'Rent', description: 'Monthly flat rent', date: '2026-06-01', isAIAutomated: false, paymentMethod: 'Bank Transfer' },
      { id: 'exp_7', userId, amount: 3200, category: 'Bills', description: 'High-speed Fiber Broadband & Electricity', date: '2026-06-02', isAIAutomated: true, paymentMethod: 'UPI' },
      { id: 'exp_8', userId, amount: 1200, category: 'Entertainment', description: 'Netflix & Spotify subscriptions', date: '2026-06-02', isAIAutomated: true, paymentMethod: 'UPI' },
      { id: 'exp_9', userId, amount: 5000, category: 'Investments', description: 'Monthly SIP in Index Mutual Fund', date: '2026-06-01', isAIAutomated: false, paymentMethod: 'UPI' }
    ];

    db.income[userId] = [
      { id: 'inc_1', userId, amount: 75000, source: 'Primary Job', description: 'Monthly software developer payroll', date: '2026-06-01' },
      { id: 'inc_2', userId, amount: 5000, source: 'Freelancing', description: 'Logo design consultation project', date: '2026-06-03' }
    ];

    db.budgets[userId] = [
      { id: 'b_1', userId, category: 'Food', limit: 8000, spent: 6000, month: '2026-06' },
      { id: 'b_2', userId, category: 'Travel', limit: 4000, spent: 2300, month: '2026-06' },
      { id: 'b_3', userId, category: 'Shopping', limit: 10000, spent: 7200, month: '2026-06' },
      { id: 'b_4', userId, category: 'Entertainment', limit: 3000, spent: 1200, month: '2026-06' },
      { id: 'b_5', userId, category: 'Bills', limit: 5000, spent: 3200, month: '2026-06' }
    ];

    db.goals[userId] = [
      { id: 'g_1', userId, title: 'Bike', targetAmount: 120000, currentAmount: 40000, targetDate: '2027-06-01', estimatedCompletionDate: '2027-05-15' },
      { id: 'g_2', userId, title: 'Emergency Fund', targetAmount: 150000, currentAmount: 60000, targetDate: '2026-12-31', estimatedCompletionDate: '2026-12-15' }
    ];

    db.investments[userId] = [
      { id: 'inv_1', userId, type: 'Index Funds', riskLevel: 'Moderate', expectedReturns: '12-14%', amount: 20000, allocationPercent: 50, suitability: 'Highly Suitable', description: 'Passive Nifty 50 Index tracking fund' },
      { id: 'inv_2', userId, type: 'Gold', riskLevel: 'Conservative', expectedReturns: '7-9%', amount: 8000, allocationPercent: 20, suitability: 'Suitable for safety', description: 'Digital Gold asset backing stable reserves' },
      { id: 'inv_3', userId, type: 'FD', riskLevel: 'Conservative', expectedReturns: '6.5%', amount: 8000, allocationPercent: 20, suitability: 'Perfect safety reserve', description: 'Secure Bank Fixed deposit' },
      { id: 'inv_4', userId, type: 'Stocks', riskLevel: 'Aggressive', expectedReturns: '15-20%', amount: 4000, allocationPercent: 10, suitability: 'High volatility risk', description: 'Selected high-growth blue-chip equities' }
    ];

    db.chats[userId] = [
      {
        id: 'c_1',
        userId,
        sender: 'assistant',
        agentType: 'Coach',
        text: "Hello! I am your FinWise Financial Coach. I've analyzed your monthly profile, income (₹75,000), and targets. I notice you are actively saving for a **New Bike** and building an **Emergency Fund**. I've constructed visual budgets matching your plan. How can I assist you with your money strategy today?",
        timestamp: new Date().toISOString()
      }
    ];

    db.alerts[userId] = [
      { id: 'al_1', title: 'Swiggy/Zomato Surge Deteceted', description: 'Your food spending is 25% higher than last week. Consider home meals.', type: 'alert', date: '2026-06-02', isRead: false },
      { id: 'al_2', title: 'Emergency Fund Tracking Well', description: 'Great news! Your emergency fund is now over 40% complete.', type: 'reminder', date: '2026-06-03', isRead: false }
    ];

    saveDb(db);
    return profile;
  },

  // Users Handlers
  getUserProfile(userId: string): UserProfile | null {
    const db = loadDb();
    return db.users[userId] || null;
  },

  updateUserProfile(userId: string, data: Partial<UserProfile>): UserProfile {
    const db = loadDb();
    const existing = db.users[userId] || {
      id: userId,
      age: 25,
      monthlyIncome: 0,
      occupation: '',
      currentSavings: 0,
      financialGoal: 'Save Money',
      currency: '₹',
      isOnboarded: false
    };

    const updated: UserProfile = {
      ...existing,
      ...data,
      id: userId
    };

    db.users[userId] = updated;

    // Initialize blank tables if empty
    if (!db.expenses[userId]) db.expenses[userId] = [];
    if (!db.income[userId]) db.income[userId] = [];
    if (!db.budgets[userId]) db.budgets[userId] = [];
    if (!db.goals[userId]) db.goals[userId] = [];
    if (!db.investments[userId]) db.investments[userId] = [];
    if (!db.chats[userId]) db.chats[userId] = [];
    if (!db.alerts[userId]) db.alerts[userId] = [];
    if (!db.reports[userId]) db.reports[userId] = [];

    saveDb(db);
    return updated;
  },

  // Expenses Handlers
  getExpenses(userId: string): Expense[] {
    const db = loadDb();
    return db.expenses[userId] || [];
  },

  addExpense(userId: string, expense: Omit<Expense, 'id' | 'userId'>): Expense {
    const db = loadDb();
    const newExpense: Expense = {
      ...expense,
      id: 'exp_' + Math.random().toString(36).substr(2, 9),
      userId
    };

    if (!db.expenses[userId]) db.expenses[userId] = [];
    db.expenses[userId].push(newExpense);

    // Update budget spent field
    if (!db.budgets[userId]) db.budgets[userId] = [];
    const dateMonth = expense.date.substring(0, 7); // e.g., "2026-06"
    const budget = db.budgets[userId].find(b => b.category === expense.category && b.month === dateMonth);
    if (budget) {
      budget.spent = (budget.spent || 0) + expense.amount;
    }

    saveDb(db);
    return newExpense;
  },

  deleteExpense(userId: string, expenseId: string): boolean {
    const db = loadDb();
    const list = db.expenses[userId] || [];
    const index = list.findIndex(e => e.id === expenseId);
    if (index !== -1) {
      const deletedObj = list[index];
      list.splice(index, 1);
      db.expenses[userId] = list;

      // Deduct from budget matching month
      const dateMonth = deletedObj.date.substring(0, 7);
      if (db.budgets[userId]) {
        const budget = db.budgets[userId].find(b => b.category === deletedObj.category && b.month === dateMonth);
        if (budget) {
          budget.spent = Math.max(0, (budget.spent || 0) - deletedObj.amount);
        }
      }

      saveDb(db);
      return true;
    }
    return false;
  },

  // Income Handlers
  getIncome(userId: string): Income[] {
    const db = loadDb();
    return db.income[userId] || [];
  },

  addIncome(userId: string, inc: Omit<Income, 'id' | 'userId'>): Income {
    const db = loadDb();
    const newIncome: Income = {
      ...inc,
      id: 'inc_' + Math.random().toString(36).substr(2, 9),
      userId
    };

    if (!db.income[userId]) db.income[userId] = [];
    db.income[userId].push(newIncome);

    saveDb(db);
    return newIncome;
  },

  deleteIncome(userId: string, incomeId: string): boolean {
    const db = loadDb();
    const list = db.income[userId] || [];
    const index = list.findIndex(e => e.id === incomeId);
    if (index !== -1) {
      list.splice(index, 1);
      db.income[userId] = list;
      saveDb(db);
      return true;
    }
    return false;
  },

  // Budgets Handlers
  getBudgets(userId: string): Budget[] {
    const db = loadDb();
    return db.budgets[userId] || [];
  },

  saveBudget(userId: string, b: Omit<Budget, 'id' | 'userId' | 'spent'>): Budget {
    const db = loadDb();
    if (!db.budgets[userId]) db.budgets[userId] = [];

    // Recalculate spent matching category and month from existing expenses
    const expenses = db.expenses[userId] || [];
    const categorySpent = expenses
      .filter(exp => exp.category === b.category && exp.date.substring(0, 7) === b.month)
      .reduce((sum, exp) => sum + exp.amount, 0);

    const existingIndex = db.budgets[userId].findIndex(x => x.category === b.category && x.month === b.month);
    
    if (existingIndex !== -1) {
      const updated: Budget = {
        ...db.budgets[userId][existingIndex],
        limit: b.limit,
        spent: categorySpent
      };
      db.budgets[userId][existingIndex] = updated;
      saveDb(db);
      return updated;
    } else {
      const newBudget: Budget = {
        ...b,
        id: 'b_' + Math.random().toString(36).substr(2, 9),
        userId,
        spent: categorySpent
      };
      db.budgets[userId].push(newBudget);
      saveDb(db);
      return newBudget;
    }
  },

  // Savings Goal Handlers
  getGoals(userId: string): SavingsGoal[] {
    const db = loadDb();
    return db.goals[userId] || [];
  },

  saveGoal(userId: string, goal: Omit<SavingsGoal, 'id' | 'userId'> & { id?: string }): SavingsGoal {
    const db = loadDb();
    if (!db.goals[userId]) db.goals[userId] = [];

    const monthlyContributionEstimate = 5000; // default estimated saving pool
    const needed = Math.max(0, goal.targetAmount - goal.currentAmount);
    const monthsRemaining = Math.ceil(needed / monthlyContributionEstimate);
    const estDate = new Date();
    estDate.setMonth(estDate.getMonth() + (monthsRemaining || 1));
    const estimatedCompletionDate = estDate.toISOString().substring(0, 10);

    if (goal.id) {
      const idx = db.goals[userId].findIndex(g => g.id === goal.id);
      if (idx !== -1) {
        db.goals[userId][idx] = {
          ...db.goals[userId][idx],
          ...goal,
          estimatedCompletionDate
        } as SavingsGoal;
        saveDb(db);
        return db.goals[userId][idx];
      }
    }

    const newGoal: SavingsGoal = {
      ...goal,
      id: 'g_' + Math.random().toString(36).substr(2, 9),
      userId,
      estimatedCompletionDate
    } as SavingsGoal;

    db.goals[userId].push(newGoal);
    saveDb(db);
    return newGoal;
  },

  deleteGoal(userId: string, goalId: string): boolean {
    const db = loadDb();
    const list = db.goals[userId] || [];
    const idx = list.findIndex(g => g.id === goalId);
    if (idx !== -1) {
      list.splice(idx, 1);
      db.goals[userId] = list;
      saveDb(db);
      return true;
    }
    return false;
  },

  // Investment Allocation Handlers
  getInvestments(userId: string): InvestmentAsset[] {
    const db = loadDb();
    return db.investments[userId] || [];
  },

  saveInvestments(userId: string, list: InvestmentAsset[]) {
    const db = loadDb();
    db.investments[userId] = list.map(item => ({ ...item, userId }));
    saveDb(db);
  },

  // Chat Handlers
  getChats(userId: string): ChatMessage[] {
    const db = loadDb();
    return db.chats[userId] || [];
  },

  addChatMessage(userId: string, message: Omit<ChatMessage, 'id' | 'userId' | 'timestamp'>): ChatMessage {
    const db = loadDb();
    const newMsg: ChatMessage = {
      ...message,
      id: 'c_' + Math.random().toString(36).substr(2, 9),
      userId,
      timestamp: new Date().toISOString()
    };

    if (!db.chats[userId]) db.chats[userId] = [];
    db.chats[userId].push(newMsg);

    saveDb(db);
    return newMsg;
  },

  clearChat(userId: string) {
    const db = loadDb();
    db.chats[userId] = [
      {
        id: 'c_reset',
        userId,
        sender: 'assistant',
        agentType: 'Coach',
        text: "I've reset our conversation thread context. Let's start fresh! Ask me anything about your cashflow, budgets, goals, or investment ideas.",
        timestamp: new Date().toISOString()
      }
    ];
    saveDb(db);
  },

  // Smart Alerts
  getAlerts(userId: string): SmartAlert[] {
    const db = loadDb();
    return db.alerts[userId] || [];
  },

  addAlert(userId: string, alert: Omit<SmartAlert, 'id' | 'date' | 'isRead'>): SmartAlert {
    const db = loadDb();
    const newAlert: SmartAlert = {
      ...alert,
      id: 'al_' + Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString().substring(0, 10),
      isRead: false
    };

    if (!db.alerts[userId]) db.alerts[userId] = [];
    db.alerts[userId].push(newAlert);
    saveDb(db);
    return newAlert;
  },

  markAlertsAsRead(userId: string) {
    const db = loadDb();
    if (db.alerts[userId]) {
      db.alerts[userId].forEach(a => a.isRead = true);
      saveDb(db);
    }
  },

  // Reports
  getReports(userId: string): MonthlyReport[] {
    const db = loadDb();
    return db.reports[userId] || [];
  },

  saveReport(userId: string, report: MonthlyReport) {
    const db = loadDb();
    if (!db.reports[userId]) db.reports[userId] = [];
    db.reports[userId].push(report);
    saveDb(db);
  }
};
