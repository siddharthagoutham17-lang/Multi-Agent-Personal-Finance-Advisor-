import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  Trash2,
  Sparkles,
  Upload,
  TrendingUp,
  Wallet,
  PiggyBank,
  AlertTriangle,
  CheckCircle2,
  Send,
  FileText,
  RefreshCw,
  User,
  ArrowRight,
  BookOpen,
  PieChart as PieIcon,
  ShieldAlert,
  ArrowDownCircle,
  Clock,
  Heart
} from 'lucide-react';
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
  FinancialInsight,
  ExpenseCategory,
  RiskLevel
} from './types';

export default function App() {
  // Session tracking
  const [userId, setUserId] = useState<string>(() => {
    const saved = localStorage.getItem('finwise_user_id');
    if (saved) return saved;
    const fresh = 'u_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('finwise_user_id', fresh);
    return fresh;
  });

  // Main UI navigation state
  const [activeTab, setActiveTab] = useState<'overview' | 'expenses' | 'budgets' | 'goals' | 'investments' | 'reports'>('overview');
  const [showLanding, setShowLanding] = useState<boolean>(true);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Demographic Onboarding form state
  const [onboardAge, setOnboardAge] = useState<number>(26);
  const [onboardIncome, setOnboardIncome] = useState<number>(75000);
  const [onboardOccupation, setOnboardOccupation] = useState<string>('Marketing Specialist');
  const [onboardSavings, setOnboardSavings] = useState<number>(30000);
  const [onboardGoal, setOnboardGoal] = useState<UserProfile['financialGoal']>('Save Money');
  const [errorText, setErrorText] = useState<string>('');

  // Core App states
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [income, setIncome] = useState<Income[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [investments, setInvestments] = useState<InvestmentAsset[]>([]);
  const [alerts, setAlerts] = useState<SmartAlert[]>([]);
  const [chats, setChats] = useState<ChatMessage[]>([]);
  const [insights, setInsights] = useState<FinancialInsight[]>([]);
  const [reports, setReports] = useState<MonthlyReport[]>([]);

  // Interactive local form elements
  const [expenseAmount, setExpenseAmount] = useState<string>('');
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>('Food');
  const [expenseDesc, setExpenseDesc] = useState<string>('');
  const [expenseDate, setExpenseDate] = useState<string>(() => new Date().toISOString().substring(0, 10));
  const [expensePayMethod, setExpensePayMethod] = useState<string>('UPI');

  const [incomeAmount, setIncomeAmount] = useState<string>('');
  const [incomeSource, setIncomeSource] = useState<string>('Primary Job');
  const [incomeDesc, setIncomeDesc] = useState<string>('');
  const [incomeDate, setIncomeDate] = useState<string>(() => new Date().toISOString().substring(0, 10));

  const [budgetCategory, setBudgetCategory] = useState<ExpenseCategory>('Food');
  const [budgetLimit, setBudgetLimit] = useState<string>('');

  const [goalTitle, setGoalTitle] = useState<'Bike' | 'Car' | 'House' | 'Vacation' | 'Emergency Fund' | 'Higher Education' | 'Retirement'>('Emergency Fund');
  const [goalTarget, setGoalTarget] = useState<string>('');
  const [goalSaved, setGoalSaved] = useState<string>('');
  const [goalTargetDate, setGoalTargetDate] = useState<string>(() => {
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    return nextYear.toISOString().substring(0, 10);
  });

  const [statementText, setStatementText] = useState<string>('');
  const [isParsingStatement, setIsParsingStatement] = useState<boolean>(false);
  const [selectedRisk, setSelectedRisk] = useState<RiskLevel>('Moderate');
  const [isGeneratingAllocation, setIsGeneratingAllocation] = useState<boolean>(false);

  // Chat interface elements
  const [chatInput, setChatInput] = useState<string>('');
  const [isChatting, setIsChatting] = useState<boolean>(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // On-fly analysis triggers on state mutation to ensure UI responds beautifully
  const [reportMonth, setReportMonth] = useState<string>(() => new Date().toISOString().substring(0, 7));
  const [newlyCreatedReport, setNewlyCreatedReport] = useState<MonthlyReport | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState<boolean>(false);

  // Common Headers with security simulation
  const getHeaders = () => ({
    'Content-Type': 'application/json',
    'x-user-id': userId
  });

  // Initial load checks
  useEffect(() => {
    fetchProfile();
  }, [userId]);

  // Sync scroll to chat box bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chats]);

  const fetchProfile = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch(`/api/profile`, { headers: getHeaders() });
      const data = await res.json();
      if (data.profile) {
        setProfile(data.profile);
        if (data.profile.isOnboarded) {
          setShowOnboarding(false);
          setShowLanding(false);
          // Pull other resources
          syncDashboardData();
        }
      }
    } catch (err) {
      console.error('Failed to parse active user context profile', err);
    } finally {
      setIsSyncing(false);
    }
  };

  const syncDashboardData = async () => {
    try {
      const [expR, incR, budR, goalR, invR, chatR, alertR, insightR, repR] = await Promise.all([
        fetch('/api/expenses', { headers: getHeaders() }).then(r => r.json()),
        fetch('/api/income', { headers: getHeaders() }).then(r => r.json()),
        fetch('/api/budgets', { headers: getHeaders() }).then(r => r.json()),
        fetch('/api/goals', { headers: getHeaders() }).then(r => r.json()),
        fetch('/api/investments', { headers: getHeaders() }).then(r => r.json()),
        fetch('/api/chats', { headers: getHeaders() }).then(r => r.json()),
        fetch('/api/alerts', { headers: getHeaders() }).then(r => r.json()),
        fetch('/api/insights', { headers: getHeaders() }).then(r => r.json()),
        fetch('/api/reports', { headers: getHeaders() }).then(r => r.json())
      ]);

      if (expR.expenses) setExpenses(expR.expenses);
      if (incR.income) setIncome(incR.income);
      if (budR.budgets) setBudgets(budR.budgets);
      if (goalR.goals) setGoals(goalR.goals);
      if (invR.investments) setInvestments(invR.investments);
      if (chatR.chats) setChats(chatR.chats);
      if (alertR.alerts) setAlerts(alertR.alerts);
      if (insightR.insights) setInsights(insightR.insights);
      if (repR.reports) setReports(repR.reports);
    } catch (err) {
      console.error('Data pull error from FinWise backend APIs', err);
    }
  };

  const triggerOnboarding = async () => {
    setErrorText('');
    if (!onboardOccupation) {
      setErrorText('Please add occupation.');
      return;
    }
    if (onboardIncome <= 0) {
      setErrorText('Please add a valid monthly income.');
      return;
    }

    try {
      const response = await fetch('/api/profile', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          age: Number(onboardAge),
          monthlyIncome: Number(onboardIncome),
          occupation: onboardOccupation,
          currentSavings: Number(onboardSavings),
          financialGoal: onboardGoal,
          isOnboarded: true,
          currency: '₹'
        })
      });
      const data = await response.json();
      if (data.profile) {
        setProfile(data.profile);
        setShowOnboarding(false);
        setShowLanding(false);
        
        // Setup initial default allocations in investments & default budgets to save CPU
        await fetch('/api/investments/generate', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify({ riskLevel: 'Moderate' })
        });

        // Initialize standard budgets
        const defaultBuds = [
          { category: 'Food', limit: Math.round(onboardIncome * 0.15) },
          { category: 'Travel', limit: Math.round(onboardIncome * 0.08) },
          { category: 'Shopping', limit: Math.round(onboardIncome * 0.10) },
          { category: 'Bills', limit: Math.round(onboardIncome * 0.12) }
        ];

        for (const item of defaultBuds) {
          await fetch('/api/budgets', {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ category: item.category, limit: item.limit })
          });
        }
        
        await syncDashboardData();
        setActiveTab('overview');
      }
    } catch (err) {
      setErrorText('Failed to save your details. Try again.');
    }
  };

  const loadDemoSandbox = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/profile/setup-demo', {
        method: 'POST',
        headers: getHeaders()
      });
      const data = await res.json();
      if (data.profile) {
        setProfile(data.profile);
        setShowLanding(false);
        setShowOnboarding(false);
        await syncDashboardData();
        setActiveTab('overview');
      }
    } catch (err) {
      console.error('Demo initiation failed', err);
    } finally {
      setIsSyncing(false);
    }
  };

  // State Mutation Handlers
  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseAmount || isNaN(Number(expenseAmount)) || Number(expenseAmount) <= 0) return;

    try {
      const r = await fetch('/api/expenses', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          amount: Number(expenseAmount),
          category: expenseCategory,
          description: expenseDesc || `${expenseCategory} expense`,
          date: expenseDate,
          paymentMethod: expensePayMethod
        })
      });
      if (r.ok) {
        setExpenseAmount('');
        setExpenseDesc('');
        await syncDashboardData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    try {
      await fetch(`/api/expenses/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      await syncDashboardData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incomeAmount || isNaN(Number(incomeAmount)) || Number(incomeAmount) <= 0) return;

    try {
      const r = await fetch('/api/income', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          amount: Number(incomeAmount),
          source: incomeSource,
          description: incomeDesc,
          date: incomeDate
        })
      });
      if (r.ok) {
        setIncomeAmount('');
        setIncomeDesc('');
        await syncDashboardData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteIncome = async (id: string) => {
    try {
      await fetch(`/api/income/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      await syncDashboardData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!budgetLimit || isNaN(Number(budgetLimit)) || Number(budgetLimit) < 0) return;

    try {
      const r = await fetch('/api/budgets', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          category: budgetCategory,
          limit: Number(budgetLimit)
        })
      });
      if (r.ok) {
        setBudgetLimit('');
        await syncDashboardData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAcceptSuggestedBudgets = async () => {
    setIsSyncing(true);
    try {
      const r = await fetch('/api/budgets/suggest', { headers: getHeaders() });
      const data = await r.json();
      if (data.suggestions) {
        for (const sug of data.suggestions) {
          await fetch('/api/budgets', {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({
              category: sug.category,
              limit: sug.suggestedLimit
            })
          });
        }
        await syncDashboardData();
        // Insert clean alert
        await fetch('/api/alerts/read', { method: 'POST', headers: getHeaders() });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTarget || isNaN(Number(goalTarget)) || Number(goalTarget) <= 0) return;

    try {
      const r = await fetch('/api/goals', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          title: goalTitle,
          targetAmount: Number(goalTarget),
          currentAmount: Number(goalSaved || 0),
          targetDate: goalTargetDate
        })
      });
      if (r.ok) {
        setGoalTarget('');
        setGoalSaved('');
        await syncDashboardData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateGoalProgress = async (goal: SavingsGoal, addition: number) => {
    try {
      await fetch('/api/goals', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          id: goal.id,
          title: goal.title,
          targetAmount: goal.targetAmount,
          currentAmount: Math.min(goal.targetAmount, goal.currentAmount + addition),
          targetDate: goal.targetDate
        })
      });
      await syncDashboardData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteGoal = async (id: string) => {
    try {
      await fetch(`/api/goals/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      await syncDashboardData();
    } catch (err) {
      console.error(err);
    }
  };

  // Statement Parsing Engine
  const handleParseStatement = async () => {
    if (!statementText.trim()) return;
    setIsParsingStatement(true);
    try {
      const r = await fetch('/api/analyze-statement', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ statementText })
      });
      const data = await r.json();
      if (data.success) {
        setStatementText('');
        await syncDashboardData();
        alert(`Awesome! Automatically categorized and loaded ${data.count} expenditures straight into database via Gemini API!`);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsParsingStatement(false);
    }
  };

  // Generate Risk investments allocations via Investment advisor agent
  const handleGenerateAllocation = async (risk: RiskLevel) => {
    setSelectedRisk(risk);
    setIsGeneratingAllocation(true);
    try {
      const res = await fetch('/api/investments/generate', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ riskLevel: risk })
      });
      const data = await res.json();
      if (data.investments) {
        setInvestments(data.investments);
        await syncDashboardData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingAllocation(false);
    }
  };

  // Send Chat message
  const handleSendChat = async (msgOverride?: string) => {
    const textToSend = msgOverride || chatInput;
    if (!textToSend.trim()) return;

    setIsChatting(true);
    setChatInput('');
    
    // Optimistic user display update
    const tempUserMsg: ChatMessage = {
      id: 'chat_temp_' + Date.now(),
      userId: userId,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toISOString()
    };
    setChats(prev => [...prev, tempUserMsg]);

    try {
      const res = await fetch('/api/chats', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ text: textToSend })
      });
      const data = await res.json();
      if (data.coachMsg) {
        await syncDashboardData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsChatting(false);
    }
  };

  const handleClearChat = async () => {
    try {
      const res = await fetch('/api/chats/clear', {
        method: 'POST',
        headers: getHeaders()
      });
      const data = await res.json();
      if (data.success) {
        setChats(data.chats);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Assemble Report Analyst
  const handleGenerateReport = async () => {
    setIsGeneratingReport(true);
    setNewlyCreatedReport(null);
    try {
      const res = await fetch('/api/reports/generate', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ month: reportMonth })
      });
      const data = await res.json();
      if (data.success) {
        setNewlyCreatedReport(data.report);
        await syncDashboardData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const handleResetSession = () => {
    localStorage.removeItem('finwise_user_id');
    const fresh = 'u_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('finwise_user_id', fresh);
    setUserId(fresh);
    setShowLanding(true);
    setProfile(null);
  };

  const handleMarkAlertsRead = async () => {
    try {
      await fetch('/api/alerts/read', { method: 'POST', headers: getHeaders() });
      await syncDashboardData();
    } catch (err) {
      console.error(err);
    }
  };

  // Dashboard Aggregations for clean visual widgets
  const totalIncomeValue = income.reduce((sum, item) => sum + item.amount, 0);
  const totalExpenseValue = expenses.reduce((sum, item) => sum + item.amount, 0);
  const netSavingsValue = Math.max(0, totalIncomeValue - totalExpenseValue);
  const savingsPaceRatio = totalIncomeValue > 0 ? Math.round((netSavingsValue / totalIncomeValue) * 100) : 0;

  // Let's compute a simple wellness index safely
  // (Incomes > Expenses, low category overbudgets, active goals)
  const computeWellnessScore = () => {
    let score = 50;
    if (totalIncomeValue > 0) {
      const ratio = totalExpenseValue / totalIncomeValue;
      if (ratio < 0.5) score += 25;
      else if (ratio < 0.8) score += 15;
      else if (ratio > 1.0) score -= 15;
    }
    const overbudgets = budgets.filter(b => b.spent > b.limit).length;
    score -= overbudgets * 8;
    if (goals.length > 0) score += 10;
    return Math.max(10, Math.min(100, score));
  };

  const computeInvestmentScore = () => {
    let score = 40;
    const totalInvested = investments.reduce((sum, item) => sum + item.amount, 0);
    if (totalInvested > 5000) score += 30;
    if (investments.length >= 3) score += 20;
    if (selectedRisk === 'Moderate') score += 10;
    return Math.max(10, Math.min(100, score));
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] font-['Inter',_sans-serif] flex flex-col antialiased">
      {/* Top Navigation Row */}
      <nav className="h-16 bg-white border-b border-slate-200 px-4 md:px-8 flex items-center justify-between sticky top-0 z-50 shadow-xs">
        <div id="finwise-logo" className="flex items-center gap-2">
          <div className="w-9 h-9 bg-[#4F46E5] rounded-[10px] flex items-center justify-center text-white shadow-md shadow-indigo-200/50">
            <TrendingUp size={20} className="stroke-[2.5]" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-800">
            FinWise<span className="text-[#4F46E5]">AI</span>
          </span>
          <span className="bg-slate-100 text-slate-500 font-mono text-[9px] px-1.5 py-0.5 rounded ml-2 border border-slate-200">
            Coach v3.5
          </span>
        </div>

        {profile && profile.isOnboarded && (
          <div className="hidden md:flex gap-6 text-[14px] font-medium text-slate-500">
            <button
              id="tab-overview"
              onClick={() => setActiveTab('overview')}
              className={`py-1.5 px-3 rounded-lg transition-colors ${activeTab === 'overview' ? 'text-[#4F46E5] font-bold bg-indigo-50/70' : 'hover:text-slate-900'}`}
            >
              Overview
            </button>
            <button
              id="tab-expenses"
              onClick={() => setActiveTab('expenses')}
              className={`py-1.5 px-3 rounded-lg transition-colors ${activeTab === 'expenses' ? 'text-[#4F46E5] font-bold bg-indigo-50/70' : 'hover:text-slate-900'}`}
            >
              Transactions
            </button>
            <button
              id="tab-budgets"
              onClick={() => setActiveTab('budgets')}
              className={`py-1.5 px-3 rounded-lg transition-colors ${activeTab === 'budgets' ? 'text-[#4F46E5] font-bold bg-indigo-50/70' : 'hover:text-slate-900'}`}
            >
              Budgets
            </button>
            <button
              id="tab-goals"
              onClick={() => setActiveTab('goals')}
              className={`py-1.5 px-3 rounded-lg transition-colors ${activeTab === 'goals' ? 'text-[#4F46E5] font-bold bg-indigo-50/70' : 'hover:text-slate-900'}`}
            >
              Savings Goals
            </button>
            <button
              id="tab-investments"
              onClick={() => setActiveTab('investments')}
              className={`py-1.5 px-3 rounded-lg transition-colors ${activeTab === 'investments' ? 'text-[#4F46E5] font-bold bg-indigo-50/70' : 'hover:text-slate-900'}`}
            >
              Investment Plan
            </button>
            <button
              id="tab-reports"
              onClick={() => setActiveTab('reports')}
              className={`py-1.5 px-3 rounded-lg transition-colors ${activeTab === 'reports' ? 'text-[#4F46E5] font-bold bg-indigo-50/70' : 'hover:text-slate-900'}`}
            >
              Reports
            </button>
          </div>
        )}

        <div className="flex items-center gap-3">
          {profile && profile.isOnboarded ? (
            <div className="flex items-center gap-2.5">
              <div className="text-right">
                <p id="user-status-premium" className="text-[9px] text-[#4F46E5] font-bold tracking-wider leading-none">AI POWERED</p>
                <p id="user-occupation" className="text-xs text-slate-500 font-medium">{profile.occupation || 'Member'}</p>
              </div>
              <button
                id="btn-reset-session"
                onClick={handleResetSession}
                title="Log Out & Reset Demo Workspace"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-all border border-slate-200"
              >
                <User size={15} />
              </button>
            </div>
          ) : (
            <div className="text-xs text-slate-400 font-medium bg-slate-50 hover:bg-slate-100 transition px-3 py-1.5 rounded-xl border border-slate-200 flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-orange-400"></div> Preview Sandbox
            </div>
          )}
        </div>
      </nav>

      {/* LANDING PAGE HERO SCREEN */}
      {showLanding && !showOnboarding && (
        <section id="landing-hero" className="flex-1 flex flex-col justify-center items-center py-12 px-6 max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-[#4F46E5] text-xs font-semibold mb-6 animate-pulse">
            <Sparkles size={13} /> Highly Intelligent Multi-Agent System Live
          </div>

          <h1 className="text-4xl md:text-6xl font-black tracking-tight text-slate-900 leading-tight">
            Your friendly <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#4F46E5] via-indigo-600 to-indigo-500">AI Financial Coach</span>
          </h1>

          <p className="mt-4 text-lg md:text-xl text-slate-600 max-w-2xl leading-relaxed">
            Track spending, save smarter, set beautiful interactive budgets, and grow your compound wealth through a unified team of 5 expert AI agents monitoring your capital strategy 24/7.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-4 w-full justify-center">
            <button
              id="hero-btn-get-started"
              onClick={() => setShowOnboarding(true)}
              className="px-8 py-4 bg-[#4F46E5] text-white font-semibold rounded-[20px] shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2 text-[16px]"
            >
              Get Started Onboarding <ArrowRight size={18} />
            </button>
            <button
              id="hero-btn-try-demo"
              onClick={loadDemoSandbox}
              disabled={isSyncing}
              className="px-8 py-4 bg-white border-2 border-slate-200 hover:border-[#4F46E5]/40 text-[#1E293B] font-semibold rounded-[20px] hover:bg-slate-50 transition-all flex items-center justify-center gap-2 text-[16px]"
            >
              {isSyncing ? (
                <>
                  <RefreshCw size={18} className="animate-spin" /> Booting demo...
                </>
              ) : (
                <>
                  Try Demo Account <Sparkles size={18} className="text-orange-400 fill-orange-400" />
                </>
              )}
            </button>
          </div>

          {/* Quick Mock Dashboard Illustration */}
          <div className="mt-12 w-full max-w-3xl rounded-[20px] border border-slate-200/80 bg-white shadow-xl shadow-slate-100 p-6 text-left">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-red-400"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                <div className="w-3 h-3 rounded-full bg-green-400"></div>
              </div>
              <span className="text-xs font-semibold text-[#4F46E5] bg-indigo-50 px-3 py-1 rounded-full">Secure Live Stream (AES-256)</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-slate-100">
                <span className="text-xs text-slate-500 font-semibold uppercase">Coach wellness Index</span>
                <p className="text-2xl font-black text-slate-800">84/100</p>
                <p className="text-[10px] text-green-600 mt-1 font-medium bg-green-50 inline-block px-1.5 py-0.5 rounded-full">★ Excellent balance</p>
              </div>
              <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-slate-100">
                <span className="text-xs text-slate-500 font-semibold uppercase">Saved to Europe Trip</span>
                <p className="text-2xl font-black text-[#1E293B]">65%</p>
                <div className="w-full h-1.5 bg-slate-200 rounded mt-2 overflow-hidden">
                  <div className="bg-[#4F46E5] h-full w-[65%]"></div>
                </div>
              </div>
              <div className="p-4 bg-indigo-500 text-white rounded-2xl shadow-indigo-100 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold opacity-80 uppercase">AI Expense Auditor</span>
                  <p className="text-xs font-semibold mt-1">"You're spending 20% more on outside food this month. Save ₹2,500 by preparing home meals."</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* USER DEMOGRAPHIC ONBOARDING QUESTIONNAIRE */}
      {showOnboarding && (
        <section id="onboarding-form" className="flex-1 flex items-center justify-center p-6 max-w-lg mx-auto w-full">
          <div className="bg-white rounded-[20px] shadow-xl border border-slate-100 p-8 w-full">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-slate-900">Configure Financial Profile</h2>
              <p className="text-slate-500 text-sm mt-1">Let's teach our 5 AI Agents about your money goals so they can customize budgets and compound advice.</p>
            </div>

            {errorText && (
              <div id="onboarding-error" className="mb-4 text-xs font-semibold text-red-600 bg-red-50 p-3 rounded-xl border border-red-100">
                ⚠️ {errorText}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">What is your age?</label>
                <input
                  id="onboard-age"
                  type="number"
                  min="5"
                  max="120"
                  value={onboardAge}
                  onChange={(e) => setOnboardAge(Math.max(1, Number(e.target.value)))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-[12px] p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Monthly Income (In INR / Rupees)</label>
                <input
                  id="onboard-income"
                  type="number"
                  min="0"
                  step="1000"
                  value={onboardIncome}
                  onChange={(e) => setOnboardIncome(Math.max(0, Number(e.target.value)))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-[12px] p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]"
                  placeholder="e.g. 75000"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Your Occupation</label>
                <input
                  id="onboard-occupation"
                  type="text"
                  value={onboardOccupation}
                  onChange={(e) => setOnboardOccupation(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-[12px] p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]"
                  placeholder="e.g. Software Engineer, Designer, Student"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Current Savings (Optional Initial Capital)</label>
                <input
                  id="onboard-savings"
                  type="number"
                  min="0"
                  value={onboardSavings}
                  onChange={(e) => setOnboardSavings(Math.max(0, Number(e.target.value)))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-[12px] p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Primary Financial Goal</label>
                <select
                  id="onboard-goal"
                  value={onboardGoal}
                  onChange={(e) => setOnboardGoal(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-[12px] p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]"
                >
                  <option value="Save Money">Save Money</option>
                  <option value="Buy a Vehicle">Buy a Vehicle</option>
                  <option value="Buy a House">Buy a House</option>
                  <option value="Emergency Fund">Build Emergency Fund</option>
                  <option value="Retirement">Retirement Planning</option>
                  <option value="Wealth Building">Active Wealth Building</option>
                </select>
              </div>
            </div>

            <button
              id="onboarding-btn-submit"
              onClick={triggerOnboarding}
              disabled={isSyncing}
              className="mt-6 w-full py-3.5 bg-[#4F46E5] hover:bg-indigo-700 text-white font-bold rounded-[15px] shadow-md transition-all flex items-center justify-center gap-2"
            >
              {isSyncing ? (
                <>
                  <RefreshCw size={16} className="animate-spin" /> Provisioning AI space...
                </>
              ) : (
                <>
                  Complete Profile Onboarding <CheckCircle2 size={16} />
                </>
              )}
            </button>

            <button
              id="onboarding-back"
              onClick={() => {
                setShowOnboarding(false);
                setShowLanding(true);
              }}
              className="mt-3 w-full text-center text-xs text-slate-400 hover:text-slate-600 font-medium py-1"
            >
              Go Back
            </button>
          </div>
        </section>
      )}

      {/* DASHBOARD USER SPACE (Full layout columns) */}
      {profile && profile.isOnboarded && (
        <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 py-6 md:py-8 flex flex-col lg:flex-row gap-6 overflow-hidden">
          {/* LEFT 2/3 COLUMN: Active Tab workspace views */}
          <div className="flex-1 flex flex-col space-y-6">
            
            {/* Header greeting summary */}
            <div className="bg-white p-6 rounded-[20px] shadow-xs border border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h1 className="text-2xl font-black text-slate-800 tracking-tight">
                  Good day, {profile.occupation.split(' ')[0]} 👋
                </h1>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Your personalized financial agents are auditing logs real-time. Target Goal: <strong className="text-slate-700">{profile.financialGoal}</strong>
                </p>
              </div>

              {/* Responsive Quick Navigation Mobile Tabs Bar (shows only on mobile instead of standard nav) */}
              <div className="flex md:hidden flex-wrap gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200 w-full sm:w-auto">
                <button
                  onClick={() => setActiveTab('overview')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-bold transition-all ${activeTab === 'overview' ? 'bg-[#4F46E5] text-white' : 'text-slate-500'}`}
                >
                  Overview
                </button>
                <button
                  onClick={() => setActiveTab('expenses')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-bold transition-all ${activeTab === 'expenses' ? 'bg-[#4F46E5] text-white' : 'text-slate-500'}`}
                >
                  Spendings
                </button>
                <button
                  onClick={() => setActiveTab('budgets')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-bold transition-all ${activeTab === 'budgets' ? 'bg-[#4F46E5] text-white' : 'text-slate-500'}`}
                >
                  Budgets
                </button>
                <button
                  onClick={() => setActiveTab('goals')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-bold transition-all ${activeTab === 'goals' ? 'bg-[#4F46E5] text-white' : 'text-slate-500'}`}
                >
                  Goals
                </button>
                <button
                  onClick={() => setActiveTab('investments')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-bold transition-all ${activeTab === 'investments' ? 'bg-[#4F46E5] text-white' : 'text-slate-500'}`}
                >
                  Invest Plan
                </button>
                <button
                  onClick={() => setActiveTab('reports')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-bold transition-all ${activeTab === 'reports' ? 'bg-[#4F46E5] text-white' : 'text-slate-500'}`}
                >
                  Report
                </button>
              </div>
            </div>

            {/* Quick Metrics Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div id="metric-income" className="bg-white p-5 rounded-[20px] shadow-xs border border-slate-100 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">MONTHLY EARNINGS</span>
                    <div className="w-7 h-7 bg-green-50 rounded-lg flex items-center justify-center text-[#22C55E]">
                      <Wallet size={15} />
                    </div>
                  </div>
                  <p className="text-xl md:text-2xl font-black text-slate-800">{profile.currency}{totalIncomeValue.toLocaleString()}</p>
                </div>
                <p className="text-[10px] text-slate-400 mt-2 font-medium">Income streams populated</p>
              </div>

              <div id="metric-expenses" className="bg-white p-5 rounded-[20px] shadow-xs border border-slate-100 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">LOCKED SPENDINGS</span>
                    <div className="w-7 h-7 bg-red-50 rounded-lg flex items-center justify-center text-[#EF4444]">
                      <ArrowDownCircle size={15} />
                    </div>
                  </div>
                  <p className="text-xl md:text-2xl font-black text-slate-800">{profile.currency}{totalExpenseValue.toLocaleString()}</p>
                </div>
                {totalIncomeValue > 0 ? (
                  <p className="text-[10px] text-red-500 mt-2 font-bold bg-red-50 inline-block px-1.5 py-0.5 rounded-full">
                    {Math.round((totalExpenseValue / totalIncomeValue) * 100)}% of earnings loaded
                  </p>
                ) : (
                  <p className="text-[10px] text-slate-400 mt-2 font-medium">Add income context first</p>
                )}
              </div>

              <div id="metric-savings" className="bg-white p-5 rounded-[20px] shadow-xs border border-slate-100 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">REMAINING CASHPOOL</span>
                    <div className="w-7 h-7 bg-indigo-50 rounded-lg flex items-center justify-center text-[#4F46E5]">
                      <PiggyBank size={15} />
                    </div>
                  </div>
                  <p className="text-xl md:text-2xl font-black text-[#4F46E5]">{profile.currency}{netSavingsValue.toLocaleString()}</p>
                </div>
                <p className="text-[10px] text-green-600 mt-2 font-bold bg-green-50 inline-block px-1.5 py-0.5 rounded-full">
                  ★ Savings rate: {savingsPaceRatio}%
                </p>
              </div>

              <div id="metric-wellness" className="bg-white p-5 rounded-[20px] shadow-xs border border-slate-100 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">HEALTH SCORE</span>
                    <div className="w-7 h-7 bg-amber-50 rounded-lg flex items-center justify-center text-amber-500">
                      <Sparkles size={14} />
                    </div>
                  </div>
                  <p className="text-xl md:text-2xl font-black text-slate-800">{computeWellnessScore()}<span className="text-xs text-slate-400">/100</span></p>
                </div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-3">
                  <div
                    className="bg-amber-400 h-full transition-all"
                    style={{ width: `${computeWellnessScore()}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* --- WORKSPACE TABS SECTION VIEWS --- */}

            {/* TAB: OVERVIEW / DASHBOARD GENERAL SUMMARY */}
            {activeTab === 'overview' && (
              <div id="tab-view-overview" className="space-y-6">
                
                {/* Visual Status Grid: Spending Warnings, Category breakdown insights, alerts */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Category budget bar indicators */}
                  <div className="bg-white p-6 rounded-[20px] shadow-xs border border-slate-100 flex flex-col">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="font-bold text-slate-800 flex items-center gap-1.5 text-base">
                        <Wallet size={16} className="text-[#4F46E5]" /> Active Budgets Audit
                      </h3>
                      <button
                        onClick={() => setActiveTab('budgets')}
                        className="text-xs font-bold text-[#4F46E5] hover:underline"
                      >
                        Adjust Caps
                      </button>
                    </div>

                    {budgets.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        <p className="text-xs text-slate-400 font-semibold mb-2">No active budget allocations set yet</p>
                        <button
                          onClick={handleAcceptSuggestedBudgets}
                          className="text-xs bg-indigo-50 border border-indigo-200 text-[#4F46E5] hover:bg-indigo-100 font-bold py-2 px-4 rounded-xl transition"
                        >
                          ⚡ Auto-set via AI planner
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-4 flex-1">
                        {budgets.map(b => {
                          const percent = b.limit > 0 ? Math.round((b.spent / b.limit) * 100) : 0;
                          let barColor = 'bg-[#22C55E]';
                          let textColor = 'text-green-600';
                          if (percent >= 100) {
                            barColor = 'bg-[#EF4444]';
                            textColor = 'text-red-500 font-bold';
                          } else if (percent >= 80) {
                            barColor = 'bg-[#F59E0B]';
                            textColor = 'text-amber-500 font-bold';
                          }

                          return (
                            <div key={b.id} className="text-xs">
                              <div className="flex justify-between font-semibold text-slate-600 mb-1">
                                <span className="flex items-center gap-1">
                                  {b.category === 'Food' ? '🍔' : b.category === 'Travel' ? '🚗' : b.category === 'Shopping' ? '🛍️' : b.category === 'Bills' ? '⚡' : '📂'} {b.category}
                                </span>
                                <span>{profile.currency}{b.spent.toLocaleString()} / {profile.currency}{b.limit.toLocaleString()}</span>
                              </div>
                              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                                <div className={`${barColor} h-full`} style={{ width: `${Math.min(100, percent)}%` }}></div>
                              </div>
                              <div className="flex justify-between items-center mt-1 text-[10px]">
                                <span className={`${textColor} font-semibold`}>{percent}% Spent</span>
                                <span className="text-slate-400">{b.limit - b.spent > 0 ? `${profile.currency}${(b.limit - b.spent).toLocaleString()} safe to use` : 'Over limit!'}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Dynamic interactive savings milestones */}
                  <div className="bg-white p-6 rounded-[20px] shadow-xs border border-slate-100 flex flex-col">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="font-bold text-slate-800 flex items-center gap-1.5 text-base">
                        <PiggyBank size={16} className="text-[#22C55E]" /> Active Micro Goals
                      </h3>
                      <button
                        onClick={() => setActiveTab('goals')}
                        className="text-xs font-bold text-[#4F46E5] hover:underline"
                      >
                        Add Goal
                      </button>
                    </div>

                    {goals.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-slate-50 rounded-2xl">
                        <p className="text-xs text-slate-400 font-medium">Provide a savings target for your home project, vehicle savings, or emergency pool.</p>
                      </div>
                    ) : (
                      <div className="space-y-4 flex-1 justify-center flex flex-col">
                        {goals.slice(0, 3).map(g => {
                          const percent = g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 0;
                          return (
                            <div key={g.id} className="p-3 bg-slate-50/70 rounded-xl border border-slate-100 text-xs">
                              <div className="flex justify-between items-center mb-1">
                                <span className="font-bold text-slate-700">
                                  {g.title === 'Bike' ? '🏍️' : g.title === 'Car' ? '🚗' : g.title === 'Emergency Fund' ? '🛡️' : '🏔️'} {g.title}
                                </span>
                                <span className="text-[10px] text-slate-400">Target: {profile.currency}{g.targetAmount.toLocaleString()}</span>
                              </div>
                              <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden mb-1">
                                <div className="bg-[#4F46E5] h-full" style={{ width: `${Math.min(100, percent)}%` }}></div>
                              </div>
                              <div className="flex justify-between text-[10px] text-slate-500">
                                <span>Saved: {profile.currency}{g.currentAmount.toLocaleString()} ({percent}%)</span>
                                <span className="text-indigo-600 font-bold">Est: {g.estimatedCompletionDate || 'N/A'}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                </div>

                {/* Highly structured financial AI multi-agent recommendations */}
                <div className="bg-white p-6 rounded-[20px] shadow-xs border border-slate-100">
                  <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-indigo-50/80 flex items-center justify-center text-[#4F46E5] border border-indigo-100 animate-pulse">
                        <Sparkles size={15} />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 text-base leading-none">AI Agent Insights Board</h3>
                        <p className="text-[10px] text-slate-400 mt-1 uppercase font-bold">5-Agent Continuous Audit</p>
                      </div>
                    </div>
                    <button
                      onClick={syncDashboardData}
                      className="text-slate-400 hover:text-slate-600 transition p-1"
                      title="Regenerate Agent Assessment"
                    >
                      <RefreshCw size={14} className="animate-hover" />
                    </button>
                  </div>

                  <div className="space-y-4">
                    {insights.length === 0 ? (
                      <div className="p-4 bg-indigo-50/50 rounded-2xl border border-dashed border-indigo-100 text-center">
                        <p className="text-xs text-slate-500 font-semibold mb-1">Retrieving AI predictions...</p>
                        <p className="text-[10px] text-slate-400">Make sure GEMINI_API_KEY is configured under Settings & Secrets.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {insights.slice(0, 4).map(ins => {
                          const isWarning = ins.type === 'danger' || ins.type === 'warning';
                          return (
                            <div
                              key={ins.id}
                              className={`p-4 rounded-2xl border transition-all hover:shadow-xs flex items-start gap-3 ${
                                ins.type === 'danger' ? 'bg-red-50/80 border-red-100' :
                                ins.type === 'warning' ? 'bg-amber-50/80 border-amber-100' :
                                ins.type === 'success' ? 'bg-green-50/80 border-green-100' :
                                'bg-indigo-50/80 border-indigo-100'
                              }`}
                            >
                              <div className="mt-0.5">
                                {ins.type === 'danger' ? <ShieldAlert className="text-[#EF4444]" size={16} /> :
                                 ins.type === 'warning' ? <AlertTriangle className="text-[#F59E0B]" size={16} /> :
                                 ins.type === 'success' ? <CheckCircle2 className="text-[#22C55E]" size={16} /> :
                                 <BookOpen className="text-[#4F46E5]" size={16} />}
                              </div>
                              <div className="text-xs">
                                <span className="font-mono text-[9px] uppercase font-bold text-slate-400 block mb-0.5">{ins.agentCreator}</span>
                                <h4 className="font-bold text-slate-800 mb-1">{ins.title}</h4>
                                <p className="text-slate-600 leading-relaxed">{ins.description}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Notifications & Warning Alerts row */}
                {alerts.length > 0 && (
                  <div className="bg-white p-5 rounded-[20px] shadow-xs border border-slate-100">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                        <ShieldAlert size={14} className="text-orange-500" /> ACTIVE ALERTS & BILL AUDITS
                      </span>
                      <button
                        onClick={handleMarkAlertsRead}
                        className="text-[10px] text-[#4F46E5] font-bold hover:underline"
                      >
                        Dismiss all alerts
                      </button>
                    </div>
                    <div className="space-y-2">
                      {alerts.map(a => (
                        <div key={a.id} className="flex justify-between items-center bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs">
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${a.type === 'critical' ? 'bg-red-500' : a.type === 'alert' ? 'bg-amber-400' : 'bg-blue-400'}`}></div>
                            <span className="font-bold text-slate-700">{a.title}</span>
                            <span className="text-slate-500 text-[11px]">— {a.description}</span>
                          </div>
                          <span className="text-[10px] font-medium text-slate-400">{a.date}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB: EXPENSES & INCOME STATEMENT UPLOADER */}
            {activeTab === 'expenses' && (
              <div id="tab-view-expenses" className="space-y-6">
                
                {/* Auto Categorizer Paste Ingestion Box */}
                <div className="bg-white p-6 rounded-[20px] shadow-sm border border-indigo-100 bg-linear-to-b from-white to-indigo-50/10">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="text-[#4F46E5] fill-indigo-100" size={18} />
                    <h3 className="font-bold text-slate-800 text-base">UPI / Bank statement Text Auto-Categorization</h3>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed mb-4">
                    Paste raw SMS text, copy-pasted spreadsheet rows, or UPI message transcripts. Our Gemini Agent will instantly parse amount, classify the category correctly (Rent, Food, Shopping, etc.), assign date, and register items cleanly into the database.
                  </p>
                  
                  <div className="flex flex-col gap-3">
                    <textarea
                      id="input-statement-text"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-mono h-20 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]"
                      placeholder="e.g. &#10;Paid Rs 2400 to HDFC Electricity bill on 2026-06-02.&#10;UPI reference txn id 4930294.&#10;Spent ₹750 at McDonald's burger outlet."
                      value={statementText}
                      onChange={(e) => setStatementText(e.target.value)}
                    ></textarea>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-slate-400 font-medium">✨ Powered by server-side Gemini Flash Model</span>
                      <button
                        id="btn-import-statement"
                        onClick={handleParseStatement}
                        disabled={isParsingStatement || !statementText.trim()}
                        className="px-5 py-2 bg-[#4F46E5] hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all disabled:opacity-50 flex items-center gap-1.5"
                      >
                        {isParsingStatement ? (
                          <>
                            <RefreshCw size={13} className="animate-spin" /> Deep parsing statement...
                          </>
                        ) : (
                          <>
                            Integrate Statement <Upload size={13} />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Manual Expense form */}
                  <form onSubmit={handleAddExpense} className="bg-white p-6 rounded-[20px] shadow-xs border border-slate-100">
                    <h3 className="font-bold text-slate-800 mb-4 text-base flex items-center gap-1.5">
                      <Plus size={16} className="text-[#EF4444]" /> Log Expenditure
                    </h3>
                    
                    <div className="space-y-3 text-xs">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-400 font-bold mb-1">Amount ({profile.currency})</label>
                          <input
                            id="exp-amount"
                            type="number"
                            required
                            min="1"
                            placeholder="e.g. 1200"
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-[#4F46E5]"
                            value={expenseAmount}
                            onChange={(e) => setExpenseAmount(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-slate-400 font-bold mb-1">Category</label>
                          <select
                            id="exp-category"
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-[#4F46E5]"
                            value={expenseCategory}
                            onChange={(e) => setExpenseCategory(e.target.value as any)}
                          >
                            <option value="Food">Food & Grocery</option>
                            <option value="Travel">Travel & Commute</option>
                            <option value="Shopping">Shopping & Wear</option>
                            <option value="Bills">Bills & Utils</option>
                            <option value="Rent">Flat Rent</option>
                            <option value="Entertainment">Fun & Subs</option>
                            <option value="Healthcare">Healthcare</option>
                            <option value="Education">Education</option>
                            <option value="Investments">Investments</option>
                            <option value="Savings">Savings Pool</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-slate-400 font-bold mb-1">Description / Merchant</label>
                        <input
                          id="exp-desc"
                          type="text"
                          required
                          placeholder="e.g. Groceries at supermarket"
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-[#4F46E5]"
                          value={expenseDesc}
                          onChange={(e) => setExpenseDesc(e.target.value)}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-400 font-bold mb-1">Date</label>
                          <input
                            id="exp-date"
                            type="date"
                            required
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none"
                            value={expenseDate}
                            onChange={(e) => setExpenseDate(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-slate-400 font-bold mb-1">Paid via</label>
                          <select
                            id="exp-method"
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none"
                            value={expensePayMethod}
                            onChange={(e) => setExpensePayMethod(e.target.value)}
                          >
                            <option value="UPI">UPI Transfer</option>
                            <option value="Card">Visa/Mastercard</option>
                            <option value="Cash">Cash Pool</option>
                            <option value="Bank Transfer">Bank NetBanking</option>
                          </select>
                        </div>
                      </div>

                      <button
                        id="btn-add-expense"
                        type="submit"
                        className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg mt-2 transition"
                      >
                        Add Receipt Record
                      </button>
                    </div>
                  </form>

                  {/* Manual Income form */}
                  <form onSubmit={handleAddIncome} className="bg-white p-6 rounded-[20px] shadow-xs border border-slate-100">
                    <h3 className="font-bold text-slate-800 mb-4 text-base flex items-center gap-1.5">
                      <Plus size={16} className="text-[#22C55E]" /> Register Income Stream
                    </h3>

                    <div className="space-y-3 text-xs">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-400 font-bold mb-1">Amount ({profile.currency})</label>
                          <input
                            id="inc-amount"
                            type="number"
                            required
                            min="1"
                            placeholder="e.g. 75000"
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-[#4F46E5]"
                            value={incomeAmount}
                            onChange={(e) => setIncomeAmount(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-slate-400 font-bold mb-1">Income Source</label>
                          <select
                            id="inc-source"
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none"
                            value={incomeSource}
                            onChange={(e) => setIncomeSource(e.target.value)}
                          >
                            <option value="Primary Job">Salary Payroll</option>
                            <option value="Freelancing">Freelance Gigs</option>
                            <option value="Rent yield">Rent yield</option>
                            <option value="Dividends">Dividends & Returns</option>
                            <option value="Other">Other gift</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-slate-400 font-bold mb-1">Short Description</label>
                        <input
                          id="inc-desc"
                          type="text"
                          placeholder="e.g. Monthly payroll payout"
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none"
                          value={incomeDesc}
                          onChange={(e) => setIncomeDesc(e.target.value)}
                        />
                      </div>

                      <div>
                        <label className="block text-slate-400 font-bold mb-1">Received Date</label>
                        <input
                          id="inc-date"
                          type="date"
                          required
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none"
                          value={incomeDate}
                          onChange={(e) => setIncomeDate(e.target.value)}
                        />
                      </div>

                      <button
                        id="btn-add-income"
                        type="submit"
                        className="w-full py-2.5 bg-[#4F46E5] hover:bg-indigo-700 text-white font-bold rounded-lg mt-2 transition"
                      >
                        Register Income Source
                      </button>
                    </div>
                  </form>

                </div>

                {/* Combined Statement logs tables */}
                <div className="bg-white p-6 rounded-[20px] shadow-xs border border-slate-100">
                  <h3 className="font-bold text-slate-800 text-base mb-4 flex items-center gap-2">
                    <FileText size={16} className="text-slate-500" /> Recent Statements Logbook
                  </h3>

                  {expenses.length === 0 && income.length === 0 ? (
                    <div className="text-center py-6 text-slate-400 text-xs">
                      No logs registered. Add manual records or import statement text to see logs.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-100 text-slate-400 font-bold">
                            <th className="py-2.5">Date</th>
                            <th>Description</th>
                            <th>Category / Source</th>
                            <th>Method</th>
                            <th className="text-right">Amount</th>
                            <th className="text-right py-2.5">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 font-medium">
                          {/* Income rows */}
                          {income.map(inc => (
                            <tr key={inc.id} className="hover:bg-slate-50/50 bg-green-50/10">
                              <td className="py-2.5 font-mono text-slate-500">{inc.date}</td>
                              <td className="text-slate-800 font-bold">
                                {inc.source} <span className="text-[10px] text-slate-400 block font-normal">{inc.description}</span>
                              </td>
                              <td><span className="bg-green-50 text-green-600 px-2 py-0.5 rounded-full text-[10px] font-bold">Income</span></td>
                              <td className="text-slate-400">—</td>
                              <td className="text-right text-green-600 font-bold">+{profile.currency}{inc.amount.toLocaleString()}</td>
                              <td className="text-right py-2.5">
                                <button
                                  onClick={() => handleDeleteIncome(inc.id)}
                                  className="text-slate-300 hover:text-red-500 p-1.5"
                                  title="Remove Income Line"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </td>
                            </tr>
                          ))}
                          {/* Expense rows */}
                          {expenses.map(exp => (
                            <tr key={exp.id} className="hover:bg-slate-50/50">
                              <td className="py-2.5 font-mono text-slate-500">{exp.date}</td>
                              <td className="text-slate-700">
                                <span className={exp.isAIAutomated ? 'text-[#4F46E5] font-semibold' : ''}>
                                  {exp.description}
                                </span>
                                {exp.isAIAutomated && (
                                  <span className="text-[9px] bg-indigo-50 text-[#4F46E5] font-mono font-bold px-1 py-0.2 rounded ml-1.5">
                                    ★ AI AUTO
                                  </span>
                                )}
                              </td>
                              <td>
                                <span className="bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full text-[10px] font-semibold">
                                  {exp.category}
                                </span>
                              </td>
                              <td className="text-slate-500 font-mono text-[10px]">{exp.paymentMethod}</td>
                              <td className="text-right text-slate-800 font-black">-{profile.currency}{exp.amount.toLocaleString()}</td>
                              <td className="text-right py-2.5">
                                <button
                                  onClick={() => handleDeleteExpense(exp.id)}
                                  className="text-slate-300 hover:text-red-500 p-1.5"
                                  title="Delete Expense LineItem"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* TAB: BUDGET PLANNER & AI COMPOSITION */}
            {activeTab === 'budgets' && (
              <div id="tab-view-budgets" className="space-y-6">
                
                {/* Advisor Recommendation Section */}
                <div className="bg-[#4F46E5]/5 border border-[#4F46E5]/10 p-6 rounded-[20px] flex flex-col md:flex-row items-center gap-6 justify-between">
                  <div className="space-y-1 text-center md:text-left">
                    <span className="bg-gradient-to-r from-[#4F46E5] to-indigo-600 text-white font-mono text-[9px] font-bold px-2 py-0.5 rounded-full">
                      BUDGET PLANNING AGENT
                    </span>
                    <h3 className="font-bold text-slate-800 text-base mt-2">Let our budget planning agent suggest balanced bounds?</h3>
                    <p className="text-xs text-slate-500 leading-relaxed max-w-xl">
                      Based on your monthly income of <strong className="text-slate-700">{profile.currency}{profile.monthlyIncome.toLocaleString()}</strong>, the agent will configure optimal standard 50-30-20 limits (leaving at least 20% for pure compound savings, capped bills, food and shopping thresholds).
                    </p>
                  </div>
                  <button
                    onClick={handleAcceptSuggestedBudgets}
                    disabled={isSyncing}
                    className="mt-2 md:mt-0 px-6 py-3 bg-[#4F46E5] hover:bg-indigo-700 text-white font-bold text-xs rounded-[15px] shadow-xs flex items-center gap-2"
                  >
                    <Sparkles size={14} className="fill-white" /> Use Smart AI Suggestions
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  
                  {/* Left Column Form */}
                  <form onSubmit={handleSaveBudget} className="bg-white p-6 rounded-[20px] shadow-xs border border-slate-100 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-slate-800 text-base mb-4 flex items-center gap-1.5">
                        <Wallet size={16} className="text-[#4F46E5]" /> Customize Category Cap
                      </h3>
                      
                      <div className="space-y-3 text-xs">
                        <div>
                          <label className="block text-slate-400 font-bold mb-1">Target Category</label>
                          <select
                            id="budget-category-select"
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-sm focus:outline-none"
                            value={budgetCategory}
                            onChange={(e) => setBudgetCategory(e.target.value as any)}
                          >
                            <option value="Food">Food & Grocery</option>
                            <option value="Travel">Travel & Commute</option>
                            <option value="Shopping">Shopping & Clothes</option>
                            <option value="Bills">Bills & Electricity</option>
                            <option value="Rent">Flat Rent</option>
                            <option value="Entertainment">Entertainment</option>
                            <option value="Healthcare">Healthcare</option>
                            <option value="Other">Other miscellaneous</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-400 font-bold mb-1">Monthly Spending Limit ({profile.currency})</label>
                          <input
                            id="budget-limit-input"
                            type="number"
                            required
                            min="0"
                            placeholder="e.g. 8000"
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-[#4F46E5]"
                            value={budgetLimit}
                            onChange={(e) => setBudgetLimit(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      id="btn-save-budget"
                      type="submit"
                      className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg mt-6 transition text-xs"
                    >
                      Save Budget Limit
                    </button>
                  </form>

                  {/* Middle and Right categories grid */}
                  <div className="bg-white p-6 rounded-[20px] shadow-xs border border-slate-100 md:col-span-2">
                    <h3 className="font-bold text-slate-800 mb-4 text-base">Active Budget Caps Performance</h3>
                    
                    {budgets.length === 0 ? (
                      <div className="text-center py-12 text-slate-400 text-xs">
                        No budget caps loaded yet. Enter boundaries on the left or load our standard multi-agent blueprints above.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {budgets.map(b => {
                          const percent = b.limit > 0 ? Math.round((b.spent / b.limit) * 100) : 0;
                          let barColor = 'bg-[#22C55E]';
                          let pillColor = 'bg-green-50 text-green-700';
                          let statusText = 'Healthy';

                          if (percent >= 100) {
                            barColor = 'bg-[#EF4444]';
                            pillColor = 'bg-red-50 text-red-700 font-bold';
                            statusText = 'Over Budget 🔴';
                          } else if (percent >= 80) {
                            barColor = 'bg-[#F59E0B]';
                            pillColor = 'bg-amber-50 text-amber-700 font-bold';
                            statusText = 'Near Limit ⚠️';
                          }

                          return (
                            <div key={b.id} className="p-4 bg-slate-50 rounded-[15px] border border-slate-100 text-xs flex flex-col justify-between space-y-3">
                              <div className="flex justify-between items-start">
                                <div>
                                  <span className="font-bold text-slate-700 text-sm">
                                    {b.category === 'Food' ? '🍔' : b.category === 'Travel' ? '🚗' : b.category === 'Shopping' ? '🛍️' : b.category === 'Bills' ? '⚡' : '📁'} {b.category}
                                  </span>
                                  <p className="text-[10px] text-slate-400 font-mono uppercase mt-0.5">{b.month}</p>
                                </div>
                                <span className={`px-2 py-0.5 rounded-full text-[9px] uppercase font-bold ${pillColor}`}>
                                  {statusText}
                                </span>
                              </div>

                              <div>
                                <div className="flex justify-between text-[11px] font-bold mb-1">
                                  <span className="text-slate-500">Spent: {profile.currency}{b.spent.toLocaleString()}</span>
                                  <span className="text-slate-800">Of {profile.currency}{b.limit.toLocaleString()}</span>
                                </div>
                                <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                                  <div className={`${barColor} h-full`} style={{ width: `${Math.min(100, percent)}%` }}></div>
                                </div>
                              </div>

                              <p className="text-[9px] text-[#4F46E5] italic leading-tight bg-white p-1.5 rounded-md border border-slate-100">
                                💡 Coach suggestion: {b.limit - b.spent > 0 
                                  ? `You've got ₹${(b.limit - b.spent).toLocaleString()} left. Try saving 10% more.` 
                                  : 'Cancel unneeded deliveries to recover balance fast.'}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                </div>

              </div>
            )}

            {/* TAB: GOALS TRACKER */}
            {activeTab === 'goals' && (
              <div id="tab-view-goals" className="space-y-6">
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  
                  {/* Goal creation Form */}
                  <form onSubmit={handleAddGoal} className="bg-white p-6 rounded-[20px] shadow-xs border border-slate-100 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-slate-800 mb-4 text-base flex items-center gap-1.5">
                        <PiggyBank size={16} className="text-[#22C55E]" /> Launch Savings Fund
                      </h3>

                      <div className="space-y-3 text-xs">
                        <div>
                          <label className="block text-slate-400 font-bold mb-1">What are you saving for?</label>
                          <select
                            id="goal-title-select"
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none"
                            value={goalTitle}
                            onChange={(e) => setGoalTitle(e.target.value as any)}
                          >
                            <option value="Emergency Fund">🛡️ Emergency Fund</option>
                            <option value="Bike">🏍️ Sports Bike Fund</option>
                            <option value="Car">🚗 Electric Car Fund</option>
                            <option value="House">🏠 Home Downpayment</option>
                            <option value="Vacation">✈️ Summer Vacation</option>
                            <option value="Higher Education">🎓 Higher Education</option>
                            <option value="Retirement">👴 Golden Retirement</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-400 font-bold mb-1">Target Absolute Goal Amount ({profile.currency})</label>
                          <input
                            id="goal-target-input"
                            type="number"
                            required
                            min="1"
                            placeholder="e.g. 100000"
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none"
                            value={goalTarget}
                            onChange={(e) => setGoalTarget(e.target.value)}
                          />
                        </div>

                        <div>
                          <label className="block text-slate-400 font-bold mb-1">Initial Savings Seed ({profile.currency})</label>
                          <input
                            id="goal-saved-input"
                            type="number"
                            min="0"
                            placeholder="e.g. 20000"
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none"
                            value={goalSaved}
                            onChange={(e) => setGoalSaved(e.target.value)}
                          />
                        </div>

                        <div>
                          <label className="block text-slate-400 font-bold mb-1">Target Accomplish Date</label>
                          <input
                            id="goal-date-input"
                            type="date"
                            required
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none"
                            value={goalTargetDate}
                            onChange={(e) => setGoalTargetDate(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      id="btn-add-goal"
                      type="submit"
                      className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg mt-6 transition text-xs"
                    >
                      Establish Savings Target
                    </button>
                  </form>

                  {/* Right goals grid */}
                  <div className="bg-white p-6 rounded-[20px] shadow-xs border border-slate-100 md:col-span-2">
                    <h3 className="font-bold text-slate-800 text-base mb-4">Your Dynamic Savings Milestones</h3>

                    {goals.length === 0 ? (
                      <div className="text-center py-12 text-slate-400 text-xs">
                        No active goals defined. Build a goal on the left to monitor compound estimations.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {goals.map(g => {
                          const percent = g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 0;
                          return (
                            <div key={g.id} className="p-4 bg-[#F8FAFC] rounded-[18px] border border-slate-100 text-xs flex flex-col justify-between space-y-4">
                              <div className="flex justify-between items-start">
                                <span className="font-black text-slate-800 text-sm flex items-center gap-1.5">
                                  {g.title === 'Bike' ? '🏍️' : g.title === 'Car' ? '🚗' : g.title === 'House' ? '🏠' : g.title === 'Emergency Fund' ? '🛡️' : '🏔️'} {g.title}
                                </span>
                                <button
                                  onClick={() => handleDeleteGoal(g.id)}
                                  className="text-slate-300 hover:text-red-500 transition p-1"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>

                              <div>
                                <div className="flex justify-between text-[11px] font-bold mb-1 text-slate-500">
                                  <span>Saved: {profile.currency}{g.currentAmount.toLocaleString()}</span>
                                  <span>Target: {profile.currency}{g.targetAmount.toLocaleString()}</span>
                                </div>
                                <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden">
                                  <div className="bg-[#22C55E] h-full" style={{ width: `${Math.min(100, percent)}%` }}></div>
                                </div>
                                <span className="text-[10px] text-green-600 block mt-1 font-bold">{percent}% Accumulated</span>
                              </div>

                              <div className="bg-white p-2 text-[10px] leading-relaxed rounded-xl border border-slate-100 text-slate-500">
                                <p>⌛ Limit milestone: {g.targetDate}</p>
                                <p className="font-bold text-indigo-600">★ Simulated Date: {g.estimatedCompletionDate || 'Loading...'}</p>
                              </div>

                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleUpdateGoalProgress(g, 1000)}
                                  className="flex-1 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 py-1.5 rounded-lg font-bold"
                                >
                                  + {profile.currency}1k
                                </button>
                                <button
                                  onClick={() => handleUpdateGoalProgress(g, 5000)}
                                  className="flex-1 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 text-[#4F46E5] py-1.5 rounded-lg font-bold"
                                >
                                  + {profile.currency}5k
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                </div>

              </div>
            )}

            {/* TAB: INVESTMENT OPTIMIZER */}
            {activeTab === 'investments' && (
              <div id="tab-view-investments" className="space-y-6">
                
                {/* Risk Selector Block */}
                <div className="bg-white p-6 rounded-[20px] shadow-sm border border-slate-100">
                  <span className="text-[10px] text-[#4F46E5] bg-indigo-50 font-bold px-2.5 py-0.5 rounded-full">
                    INVESTMENT ADVISOR AGENT
                  </span>
                  
                  <h3 className="font-extrabold text-slate-800 text-base mt-2 mb-1">Tailored Asset Allocation Engine</h3>
                  <p className="text-xs text-slate-500 leading-relaxed mb-6">
                    Our advisor AI plans risk allocations relative to your profile. Select your risk comfort level below, and click generate portfolio to map optimal distributions across Index tracking funds, sovereign gold, FDs, and growth equities.
                  </p>

                  <div className="flex flex-wrap items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100 mb-6">
                    <span className="text-xs font-bold text-slate-500">Risk Profile Strategy:</span>
                    
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedRisk('Conservative')}
                        className={`text-xs px-4 py-2 font-black rounded-lg border-2 transition ${selectedRisk === 'Conservative' ? 'bg-green-500 border-green-600 text-white' : 'bg-white border-slate-200 hover:border-slate-300'}`}
                      >
                        Conservative (Low Risk)
                      </button>
                      <button
                        onClick={() => setSelectedRisk('Moderate')}
                        className={`text-xs px-4 py-2 font-black rounded-lg border-2 transition ${selectedRisk === 'Moderate' ? 'bg-[#4F46E5] border-[#4F46E5] text-white' : 'bg-white border-slate-200 hover:border-slate-300'}`}
                      >
                        Moderate (Balanced)
                      </button>
                      <button
                        onClick={() => setSelectedRisk('Aggressive')}
                        className={`text-xs px-4 py-2 font-black rounded-lg border-2 transition ${selectedRisk === 'Aggressive' ? 'bg-red-500 border-red-600 text-white' : 'bg-white border-slate-200 hover:border-slate-300'}`}
                      >
                        Aggressive (High growth)
                      </button>
                    </div>

                    <button
                      id="btn-generate-allocation"
                      onClick={() => handleGenerateAllocation(selectedRisk)}
                      disabled={isGeneratingAllocation}
                      className="ml-auto px-5 py-2.5 bg-slate-900 text-white rounded-xl shadow-xs text-xs font-extrabold hover:bg-slate-800 transition disabled:opacity-50 inline-flex items-center gap-1.5"
                    >
                      {isGeneratingAllocation ? (
                        <>
                          <RefreshCw size={13} className="animate-spin" /> Structuring portfolio...
                        </>
                      ) : (
                        <>
                          Optimize Allocation <Sparkles size={13} />
                        </>
                      )}
                    </button>
                  </div>

                  {/* Allocation output assets cards */}
                  {investments.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 text-xs bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                      No active investments allocated. Click "Optimize Allocation" to allow the Investment advisor agent to draft allocation proposals.
                    </div>
                  ) : (
                    <div>
                      <div className="flex justify-between items-center mb-4">
                        <span className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">
                          Optimized {selectedRisk} Allocation Strategy
                        </span>
                        <span className="text-xs bg-blue-50 text-blue-600 px-2.5 py-0.5 rounded-full font-bold">
                          Total score: {computeInvestmentScore()}/100 Excellent
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {investments.map(inv => (
                          <div key={inv.id} className="p-4 bg-white border border-slate-100 rounded-2xl shadow-xs flex flex-col justify-between">
                            <div>
                              <div className="flex justify-between items-center mb-1">
                                <span className="font-extrabold text-slate-800 text-sm">
                                  {inv.type === 'FD' ? '🏦 FD Savings' : inv.type === 'Gold' ? '🪙 Gold Asset' : inv.type === 'Index Funds' ? '📈 Index Fund' : '📊 Direct Equity'}
                                </span>
                                <span className="text-[10px] bg-indigo-50 text-[#4F46E5] font-black px-2 py-0.5 rounded-lg">
                                  {inv.allocationPercent}%
                                </span>
                              </div>
                              <span className="text-[10px] font-bold text-green-600 mt-1 block">Expected Yield: {inv.expectedReturns}</span>
                              <p className="text-slate-500 leading-relaxed text-[11px] mt-2 mb-3">{inv.description}</p>
                            </div>

                            <div className="border-t border-slate-50 pt-2 text-[10px] text-slate-400 font-medium">
                              <p>Suitability: <span className="text-slate-600 font-bold">{inv.suitability}</span></p>
                              <p className="mt-0.5">Allocated flow: <strong className="text-slate-800">{profile.currency}{inv.amount.toLocaleString()}</strong></p>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="mt-6 p-4 bg-yellow-50 text-[11px] font-medium leading-relaxed rounded-xl border border-yellow-100 text-[#F59E0B] flex items-center gap-2">
                        <ShieldAlert size={14} className="flex-shrink-0" />
                        Disclaimer: Recommendations represent educational asset guidelines formulated by continuous machine predictions. No direct financial risk liability assumed.
                      </div>
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* TAB: MONTHLY COHESIVE REPORT GENERATION */}
            {activeTab === 'reports' && (
              <div id="tab-view-reports" className="space-y-6">
                
                <div className="bg-white p-6 rounded-[20px] shadow-sm border border-slate-100">
                  <h3 className="font-black text-slate-800 text-base mb-2">Create Monthly Statement & Auditor Review</h3>
                  <p className="text-xs text-slate-500 leading-relaxed mb-6">
                    Assemble and consolidate incomes, spending metrics, and category caps. The advisor agents will generate an encouraging monthly health analysis report summary which can be printed or saved.
                  </p>

                  <div className="flex flex-wrap items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100 mb-6">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-500">Pick Target Month:</span>
                      <input
                        id="report-month-input"
                        type="month"
                        className="bg-white border border-slate-200 rounded-lg p-1.5 text-xs focus:outline-none"
                        value={reportMonth}
                        onChange={(e) => setReportMonth(e.target.value)}
                      />
                    </div>

                    <button
                      id="btn-create-report"
                      onClick={handleGenerateReport}
                      disabled={isGeneratingReport}
                      className="px-5 py-2.5 bg-[#4F46E5] text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition disabled:opacity-50 flex items-center gap-1.5"
                    >
                      {isGeneratingReport ? (
                        <>
                          <RefreshCw size={13} className="animate-spin" /> Compiling statement blocks...
                        </>
                      ) : (
                        <>
                          Assemble Monthly Report <FileText size={13} />
                        </>
                      )}
                    </button>
                  </div>

                  {newlyCreatedReport && (
                    <div id="printable-statement" className="p-6 bg-slate-50 rounded-2xl border border-slate-200 text-xs select-text space-y-4">
                      <div className="border-b border-slate-200 pb-4 flex justify-between items-start">
                        <div>
                          <p className="text-xs text-slate-400 font-bold uppercase tracking-wider leading-none">FinWise Statement Report</p>
                          <h2 className="text-xl font-bold mt-1 text-slate-800">Statement period: {newlyCreatedReport.month}</h2>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-slate-400">Compiled: {newlyCreatedReport.generatedAt.substring(0, 10)}</p>
                          <span className="text-[9px] bg-green-50 text-green-700 font-mono font-bold px-2 py-0.5 rounded-full">SECURE CLOUD SEAL</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-white p-3 rounded-xl border border-slate-100">
                          <p className="text-slate-400 text-[10px] uppercase font-bold">Consolidated Income</p>
                          <p className="text-base font-bold text-green-600">+{profile.currency}{newlyCreatedReport.incomeSummary.toLocaleString()}</p>
                        </div>
                        <div className="bg-white p-3 rounded-xl border border-slate-100">
                          <p className="text-slate-400 text-[10px] uppercase font-bold">Consolidated Spendings</p>
                          <p className="text-base font-bold text-slate-800">-{profile.currency}{newlyCreatedReport.expenseSummary.toLocaleString()}</p>
                        </div>
                        <div className="bg-white p-3 rounded-xl border border-slate-100">
                          <p className="text-slate-400 text-[10px] uppercase font-bold">Consolidated Remaining Cash</p>
                          <p className="text-base font-bold text-[#4F46E5]">{profile.currency}{newlyCreatedReport.savingsSummary.toLocaleString()}</p>
                        </div>
                      </div>

                      <div className="bg-white p-4 rounded-xl border border-slate-100 space-y-3">
                        <h4 className="font-bold text-slate-700">Category Budgets Audited</h4>
                        {newlyCreatedReport.budgetPerformance.length === 0 ? (
                          <p className="text-[10px] text-slate-400 font-bold">No budgets were configured matching this statement timeframe.</p>
                        ) : (
                          <div className="space-y-2">
                            {newlyCreatedReport.budgetPerformance.map((b, i) => (
                              <div key={i} className="flex justify-between items-center border-b border-slate-50 pb-1.5">
                                <span className="font-bold text-slate-600">{b.category} Cap</span>
                                <div className="text-right flex items-center gap-2">
                                  <span className="text-[10px] text-slate-500">Spent {profile.currency}{b.spent.toLocaleString()} / {profile.currency}{b.limit.toLocaleString()}</span>
                                  <span className={`px-2 py-0.2 rounded font-mono text-[9px] uppercase font-bold leading-none ${b.status === 'Healthy' ? 'bg-green-50 text-green-600' : b.status === 'Near Limit' ? 'bg-amber-100 text-amber-700' : 'bg-red-50 text-red-500'}`}>
                                    {b.status}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="bg-white p-4 rounded-xl border border-slate-100 text-[11px] leading-relaxed">
                        <span className="text-[#4F46E5] font-black uppercase text-[10px] block mb-1">Lead Reporter Agent Recommendations</span>
                        <div className="text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                          {newlyCreatedReport.aiAgentRecommendations}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => window.print()}
                          className="px-4 py-2 bg-slate-900 text-white rounded-lg font-bold hover:bg-slate-800 transition"
                        >
                          Print PDF / Hardcopy
                        </button>
                        <button
                          onClick={() => {
                            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(newlyCreatedReport, null, 2));
                            const downloadAnchor = document.createElement('a');
                            downloadAnchor.setAttribute("href",     dataStr);
                            downloadAnchor.setAttribute("download", `FinWise_Report_${newlyCreatedReport.month}.json`);
                            document.body.appendChild(downloadAnchor);
                            downloadAnchor.click();
                            downloadAnchor.remove();
                          }}
                          className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg font-bold transition"
                        >
                          Export Raw JSON
                        </button>
                      </div>

                    </div>
                  )}

                  {reports.length > 0 && !newlyCreatedReport && (
                    <div className="mt-8 space-y-3">
                      <h4 className="font-bold text-slate-800 text-xs uppercase text-slate-400 tracking-wider">Historical Statements Compiled</h4>
                      <div className="space-y-2">
                        {reports.map(rep => (
                          <div key={rep.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs flex justify-between items-center">
                            <div>
                              <span className="font-bold text-slate-700">Statement period: {rep.month}</span>
                              <p className="text-[10px] text-slate-400">Remaining Balance: {profile.currency}{rep.savingsSummary.toLocaleString()}</p>
                            </div>
                            <button
                              onClick={() => setNewlyCreatedReport(rep)}
                              className="text-xs bg-white hover:bg-slate-100 text-slate-700 font-bold px-3 py-1.5 rounded-lg border border-slate-200 transition"
                            >
                              Open Report
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

              </div>
            )}

          </div>

          {/* RIGHT SIDEBAR: Collaborative multi-agent Chatbot bubble panel */}
          <div className="w-full lg:w-[380px] bg-white border border-slate-200 rounded-[20px] shadow-sm flex flex-col h-[650px] lg:h-[750px] relative">
            
            {/* Header info bar */}
            <div className="p-4 border-b border-slate-100 bg-slate-50/70 rounded-t-[20px] flex justify-between items-center">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="font-black text-xs text-slate-500 tracking-wider uppercase">COLLABORATIVE COACH PANEL</span>
                </div>
                <p className="text-[9px] text-slate-400 mt-0.5 uppercase font-bold">5 Expert Agents ready</p>
              </div>
              <button
                onClick={handleClearChat}
                className="text-[10px] text-slate-400 hover:text-red-500 font-bold"
                title="Clear statement chat context"
              >
                Reset thread
              </button>
            </div>

            {/* Chat output */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {chats.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-6 text-center text-slate-400 space-y-2 text-xs">
                  <Sparkles size={24} className="text-[#4F46E5] animate-bounce" />
                  <p className="font-bold text-slate-600">FinWise Coach is active</p>
                  <p>Ask our experts about your spending boundaries, gold investment hedging suitability, or SIP wealth calculations!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {chats.map((msg, idx) => (
                    <div
                      key={msg.id || idx}
                      className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                    >
                      {msg.sender === 'assistant' && (
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase leading-none ${
                            msg.agentType === 'Analyzer' ? 'bg-red-100 text-red-700 border border-red-200' :
                            msg.agentType === 'Planner' ? 'bg-amber-100 text-amber-700 border border-amber-200' :
                            msg.agentType === 'Investment' ? 'bg-blue-100 text-blue-700 border border-blue-200' :
                            msg.agentType === 'Goal' ? 'bg-green-100 text-green-700 border border-green-200' :
                            'bg-indigo-100 text-indigo-700 border border-indigo-200'
                          }`}>
                            ⚡ {msg.agentType ? `${msg.agentType} Agent` : 'Financial Coach'}
                          </span>
                        </div>
                      )}
                      <div
                        className={`p-3.5 rounded-[18px] max-w-[85%] text-xs leading-relaxed ${
                          msg.sender === 'user'
                            ? 'bg-[#4F46E5] text-white font-medium'
                            : 'bg-[#F8FAFC] text-slate-700 border border-slate-200/60'
                        }`}
                      >
                        {msg.text}
                      </div>

                      <span className="text-[8.5px] text-slate-400 font-mono mt-1 px-1">
                        {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>
                  ))}
                  <div ref={chatBottomRef} />
                </div>
              )}
            </div>

            {/* Quick preconfigured prompting cues block */}
            <div className="p-3 border-t border-slate-50 bg-slate-50/30">
              <span className="text-[9px] font-bold text-slate-400 block mb-1.5 uppercase">Quick Assistant Prompts</span>
              <div className="flex flex-col gap-1">
                <button
                  onClick={() => handleSendChat("Can I afford a ride or buy a bike next year?")}
                  className="text-left text-[10.5px] p-2 bg-white hover:bg-slate-100 rounded-lg text-slate-600 transition border border-slate-100 font-medium"
                >
                  "Can I afford a bike next year?"
                </button>
                <button
                  onClick={() => handleSendChat("Where am I overspending the most relative to budgets?")}
                  className="text-left text-[10.5px] p-2 bg-white hover:bg-slate-100 rounded-lg text-slate-600 transition border border-slate-100 font-medium"
                >
                  "Where am I overspending?"
                </button>
                <button
                  onClick={() => handleSendChat("Suggest a simple conservative investment plan.")}
                  className="text-left text-[10.5px] p-2 bg-white hover:bg-slate-100 rounded-lg text-slate-600 transition border border-slate-100 font-medium"
                >
                  "Suggest an investment plan."
                </button>
                <button
                  onClick={() => handleSendChat("Explain how Systemic Investment Plans (SIPs) work in simple terms")}
                  className="text-left text-[10.5px] p-2 bg-white hover:bg-slate-100 rounded-lg text-slate-600 transition border border-slate-100 font-medium"
                >
                  "How do SIPs work simply?"
                </button>
              </div>
            </div>

            {/* Input keyboard bar */}
            <div className="p-3.5 border-t border-slate-200/80 rounded-b-[20px] bg-white">
              <div className="relative">
                <input
                  id="chat-user-input"
                  type="text"
                  placeholder="Ask your coach anything..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-[14px] py-3.5 pl-4 pr-11 text-xs focus:outline-none focus:ring-1 focus:ring-[#4F46E5] focus:bg-white"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSendChat();
                  }}
                  disabled={isChatting}
                />
                <button
                  id="btn-send-chat"
                  onClick={() => handleSendChat()}
                  disabled={isChatting || !chatInput.trim()}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-[#4F46E5] hover:bg-indigo-700 text-white rounded-lg flex items-center justify-center transition disabled:opacity-50"
                >
                  <Send size={12} className="stroke-[2.5]" />
                </button>
              </div>
            </div>

          </div>

        </main>
      )}

      {/* Footer system details */}
      <footer className="mt-auto h-12 bg-slate-900 text-slate-450 px-4 md:px-8 flex items-center justify-between text-[10px] font-mono select-none border-t border-slate-800">
        <div className="flex gap-4 md:gap-6 items-center">
          <span className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div> 5 AI COGNITIVE AGENTS ACTIVE
          </span>
          <span className="hidden md:inline text-slate-600">|</span>
          <span className="hidden md:inline">Last Consolidated Auto Sync: Just now</span>
        </div>
        <div className="flex gap-4">
          <span className="hidden sm:inline text-slate-600">Bank Security protocol (AES-256 encrypted storage)</span>
          <span className="flex items-center text-[#4F46E5] font-sans gap-0.5 font-bold">
            FinWise Coach with <Heart size={10} className="fill-[#4F46E5] stroke-none" />
          </span>
        </div>
      </footer>
    </div>
  );
}
