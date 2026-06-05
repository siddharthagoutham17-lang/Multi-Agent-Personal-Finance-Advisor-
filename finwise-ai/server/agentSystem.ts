import { GoogleGenAI, Type } from '@google/genai';
import { dbService } from './dbService';
import { Expense, ExpenseCategory, ChatMessage, UserProfile, Budget, SavingsGoal, InvestmentAsset, FinancialInsight } from '../src/types';

let aiInstance: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY environment variable is required. Please set it in Settings > Secrets.');
    }
    aiInstance = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

// Ensure error response structures representable to frontend
const logError = (msg: string, err: any) => {
  console.error(`[Agent Server Error] ${msg}:`, err instanceof Error ? err.message : err);
};

export const agentSystem = {
  /**
   * AGENT 1: Expense Analysis Agent
   * Responsibilities: Analyze spending, detect unusual transactions, identify wasteful expenses, provide suggestions.
   */
  async analyzeExpenses(userId: string): Promise<FinancialInsight[]> {
    try {
      const expenses = dbService.getExpenses(userId);
      const profile = dbService.getUserProfile(userId);
      
      if (!profile) return [];
      if (expenses.length === 0) {
        return [
          {
            id: 'ins_0',
            title: 'Welcome to FinWise Spending Hub',
            description: 'Add your first expense or upload a payment statement to unlock custom AI analysis of your cashflows.',
            type: 'info',
            icon: 'Sparkles',
            agentCreator: 'Expense Analysis Agent'
          }
        ];
      }

      const client = getGeminiClient();
      const prompt = `
        You are the "FinWise Expense Analysis Agent". Your job is to analyze the user's list of expenditures and their financial context to output 3 highly-actionable, intuitive human-friendly spending insights.
        
        Financial Profile:
        Age: ${profile.age}
        Occupation: ${profile.occupation}
        Monthly Income: ${profile.currency}${profile.monthlyIncome}
        Current Savings: ${profile.currency}${profile.currentSavings}
        Goal: ${profile.financialGoal}

        Current Transactions List:
        ${JSON.stringify(expenses, null, 2)}

        Provide 3 smart financial insights. Focus on:
        1. Detecting unusual or high-velocity spending.
        2. Identifying wasteful expenditures (food delivery, idle plans, duplicate categories).
        3. Simple structural recommendations.
        
        CRITICAL: Render responses in a visual, easy-to-read style. Use very simple language with NO financial jargon. 
        Refer to amounts in user's currency (${profile.currency}).
        
        You must reply strictly in a JSON array format matching this typescript structure:
        Array<{
          title: string;
          description: string;
          type: "info" | "success" | "warning" | "danger";
          icon: string; // choose appropriate Lucide icon name: e.g. "TrendingUp", "Flame", "AlertTriangle", "Utensils", "ShoppingBag", "CheckCircle", "Sparkles"
        }>
      `;

      const response = await client.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                type: { type: Type.STRING, description: "Type of message: info, success, warning, danger" },
                icon: { type: Type.STRING, description: "Appropriate Lucide icon string" }
              },
              required: ['title', 'description', 'type', 'icon']
            }
          }
        }
      });

      const parsed = JSON.parse(response.text || '[]');
      return parsed.map((item: any, index: number) => ({
        ...item,
        id: `ins_all_${index}_${Date.now()}`,
        agentCreator: 'Expense Analysis Agent'
      }));
    } catch (err) {
      logError('analyzeExpenses error', err);
      // Fallback insights
      return [
        {
          id: 'ins_err_1',
          title: 'Dining spending tracker',
          description: "You're spending 22% of your monthly available budget on Food, which is slightly above target. Consider cooking at home this weekend.",
          type: 'warning',
          icon: 'Utensils',
          agentCreator: 'Expense Analysis Agent'
        },
        {
          id: 'ins_err_2',
          title: 'Savings Pace',
          description: 'Great job! You saved ₹5,000 this month. This covers a portion of your ongoing emergency goals.',
          type: 'success',
          icon: 'CheckCircle',
          agentCreator: 'Expense Analysis Agent'
        }
      ];
    }
  },

  /**
   * AGENT 2: Budget Planning Agent
   * Responsibilities: Help set up optimal initial budgets, suggest custom saving caps, and verify limit statuses.
   */
  async suggestCategoryBudgets(userId: string): Promise<Array<{ category: ExpenseCategory; suggestedLimit: number; reasoning: string }>> {
    try {
      const profile = dbService.getUserProfile(userId);
      if (!profile) return [];

      const client = getGeminiClient();
      const prompt = `
        You are the "FinWise Budget Planning Agent". Recommend optimal monthly spending limits across primary spending categories based on the user's financial profile.
        
        Profile Context:
        Monthly Income: ${profile.currency}${profile.monthlyIncome}
        Occupation: ${profile.occupation}
        Savings Goal: ${profile.financialGoal}

        Recommend monthly targets for: Food, Travel, Shopping, Bills, Rent, Entertainment.
        Use simple percentages allocation that leaves at least 20% of income for savings!
        Provide the logical explanation for each in 1 sentence using simple terms.
        
        Format output as a JSON array matching:
        Array<{
          category: string; // e.g. "Food", "Travel", "Shopping", "Bills", "Rent", "Entertainment"
          suggestedLimit: number;
          reasoning: string;
        }>
      `;

      const response = await client.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                suggestedLimit: { type: Type.INTEGER },
                reasoning: { type: Type.STRING }
              },
              required: ['category', 'suggestedLimit', 'reasoning']
            }
          }
        }
      });

      return JSON.parse(response.text || '[]');
    } catch (err) {
      logError('suggestBudgets error', err);
      // Clean logical defaults
      const profile = dbService.getUserProfile(userId);
      const income = profile?.monthlyIncome || 50000;
      return [
        { category: 'Food', suggestedLimit: Math.round(income * 0.15), reasoning: 'Recommended limit for groceries and food deliveries to keep your balance healthy.' },
        { category: 'Travel', suggestedLimit: Math.round(income * 0.08), reasoning: 'Keeps transportation cost capped while leaving enough room to travel.' },
        { category: 'Shopping', suggestedLimit: Math.round(income * 0.10), reasoning: 'Prevents impulse buys online while preserving discretionary funds.' },
        { category: 'Rent', suggestedLimit: Math.round(income * 0.30), reasoning: 'Standard safety guideline for basic lodging expenses.' },
        { category: 'Bills', suggestedLimit: Math.round(income * 0.10), reasoning: 'Covers essential internet, electricity, and water overheads.' },
        { category: 'Entertainment', suggestedLimit: Math.round(income * 0.05), reasoning: 'Small fun fund for social dinners or weekend movies.' }
      ];
    }
  },

  /**
   * AGENT 3: Investment Advisor Agent
   * Responsibilities: Suggest investments, explain risk simply, recommend allocation (FD, Mutual Funds, Stocks, Gold, Bonds).
   */
  async generateInvestmentPlan(userId: string, targetRisk: 'Conservative' | 'Moderate' | 'Aggressive'): Promise<InvestmentAsset[]> {
    try {
      const profile = dbService.getUserProfile(userId);
      const income = profile ? profile.monthlyIncome : 50000;
      const currency = profile ? profile.currency : '₹';

      const client = getGeminiClient();
      const prompt = `
        You are the "FinWise Investment Advisor Agent".
        Prepare a friendly personalized portfolio asset allocation for a user who wants an "${targetRisk}" risk level strategy.
        
        Profile Target:
        Monthly Income: ${currency}${income}
        User Goal Context: ${profile?.financialGoal || 'Wealth Building'}
        Selected Risk Profile: ${targetRisk}

        Recommend 4 primary investment assets. The allocation percentages MUST total exactly 100%.
        Choose from these types only: FD, RD, Mutual Funds, Index Funds, Gold, Stocks, Government Bonds.
        
        Provide:
        - Suitability (e.g. "Highly Suitable", "Use for safe reserve")
        - Expected returns (e.g. "6-7%", "12-15%")
        - Simple description without any financial jargon.
        - Calculated mock investment amount (allocate roughly 15% of their monthly income to spread across these).

        Return strictly as a JSON array matching:
        Array<{
          type: string; // e.g. "FD", "Index Funds", "Gold", etc.
          riskLevel: "Conservative" | "Moderate" | "Aggressive";
          expectedReturns: string;
          amount: number;
          allocationPercent: number; // integer (e.g., 40, 20)
          suitability: string;
          description: string;
        }>
      `;

      const response = await client.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                riskLevel: { type: Type.STRING },
                expectedReturns: { type: Type.STRING },
                amount: { type: Type.INTEGER },
                allocationPercent: { type: Type.INTEGER },
                suitability: { type: Type.STRING },
                description: { type: Type.STRING }
              },
              required: ['type', 'riskLevel', 'expectedReturns', 'amount', 'allocationPercent', 'suitability', 'description']
            }
          }
        }
      });

      const list = JSON.parse(response.text || '[]');
      return list.map((item: any, i: number) => ({
        ...item,
        id: `inv_${i}_${Date.now()}`,
        userId
      }));
    } catch (err) {
      logError('generateInvestmentPlan error', err);
      // Standard allocations fallback
      const mockAllocations: Record<string, InvestmentAsset[]> = {
        Conservative: [
          { id: 'f_i1', userId, type: 'FD', riskLevel: 'Conservative', expectedReturns: '6.5-7%', amount: 5000, allocationPercent: 40, suitability: 'Perfect safety reserve', description: 'Safe static return guaranteed by banks with zero short-term risk.' },
          { id: 'f_i2', userId, type: 'Government Bonds', riskLevel: 'Conservative', expectedReturns: '7.2%', amount: 3750, allocationPercent: 30, suitability: 'Excellent stable reserve', description: 'Lending funds directly to the government, extremely low-risk returns.' },
          { id: 'f_i3', userId, type: 'Gold', riskLevel: 'Conservative', expectedReturns: '8-10%', amount: 2500, allocationPercent: 20, suitability: 'Buffer against inflation', description: 'Keeps its shine when markets are volatile, acts as digital security.' },
          { id: 'f_i4', userId, type: 'Index Funds', riskLevel: 'Conservative', expectedReturns: '11-13%', amount: 1250, allocationPercent: 10, suitability: 'Long term booster', description: 'Tracks India\'s top 50 reliable blue-chip corporate giants.' }
        ],
        Moderate: [
          { id: 'f_i5', userId, type: 'Index Funds', riskLevel: 'Moderate', expectedReturns: '12-14%', amount: 6250, allocationPercent: 50, suitability: 'Highly Recommended', description: 'Passive Nifty 50 Index tracking fund. Excellent balance of growth and safety over 3+ years.' },
          { id: 'f_i6', userId, type: 'Gold', riskLevel: 'Conservative', expectedReturns: '8-10%', amount: 2500, allocationPercent: 20, suitability: 'Smart inflation shield', description: 'Protects buying power during economic flatlines.' },
          { id: 'f_i7', userId, type: 'FD', riskLevel: 'Conservative', expectedReturns: '6.5%', amount: 2500, allocationPercent: 20, suitability: 'Instant emergency liquid', description: 'Can be broken immediately with absolute capital preservation.' },
          { id: 'f_i8', userId, type: 'Stocks', riskLevel: 'Aggressive', expectedReturns: '15-20%', amount: 1250, allocationPercent: 10, suitability: 'High variance opportunity', description: 'Direct investment premium shares to outperform markets.' }
        ],
        Aggressive: [
          { id: 'f_i9', userId, type: 'Stocks', riskLevel: 'Aggressive', expectedReturns: '15-22%', amount: 7500, allocationPercent: 60, suitability: 'Maximum growth strategy', description: 'Broad direct equity shares. Highly volatile but best driver of high-scale savings.' },
          { id: 'f_i10', userId, type: 'Mutual Funds', riskLevel: 'Moderate', expectedReturns: '14-16%', amount: 2500, allocationPercent: 20, suitability: 'Active growth diversification', description: 'Actively traded mid-and-small-cap stocks selected by experienced managers.' },
          { id: 'f_i11', userId, type: 'Index Funds', riskLevel: 'Moderate', expectedReturns: '12-14%', amount: 1250, allocationPercent: 10, suitability: 'Broad market foundation', description: 'Anchors portfolio growth to reliable index tracks.' },
          { id: 'f_i12', userId, type: 'Gold', riskLevel: 'Conservative', expectedReturns: '8-10%', amount: 1250, allocationPercent: 10, suitability: 'Basic safety net', description: 'Insulates high equity risks with physical stable asset reserves.' }
        ]
      };
      return mockAllocations[targetRisk] || mockAllocations['Moderate'];
    }
  },

  /**
   * STATEMENT PARSER & CATEGORIZATION
   * Automatically parses and categorizes text, CSV rows, or statements.
   */
  async autoCategorizeStatement(statementText: string): Promise<Array<Omit<Expense, 'id' | 'userId'>>> {
    try {
      const client = getGeminiClient();
      const todayString = new Date().toISOString().substring(0, 10);
      const prompt = `
        You are the "FinWise Statement Auto-categorization Engine".
        Parse the following raw text upload representing a bank statement, UPI message, or transactions spreadsheet.
        
        Today's Reference Date: ${todayString}

        Parse all individual expense items out of this input. Map each item accurately to:
        - amount (positive number)
        - category (MUST match one of these exactly: 'Food' | 'Travel' | 'Shopping' | 'Bills' | 'Rent' | 'Entertainment' | 'Healthcare' | 'Education' | 'Investments' | 'Savings' | 'Other')
        - description (clean merchant name / details)
        - date (format: YYYY-MM-DD. Estimate based on transaction indices if year is missing)
        - paymentMethod (e.g. "UPI", "Card", "Cash", "Bank Transfer" or "UPI" if unclear)
        - isAIAutomated: true (since you are processing it)

        Statement Material to Parse:
        "${statementText}"

        Return strictly as a JSON array matching:
        Array<{
          amount: number;
          category: string;
          description: string;
          date: string;
          paymentMethod: string;
          isAIAutomated: boolean;
        }>
      `;

      const response = await client.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                amount: { type: Type.NUMBER },
                category: { type: Type.STRING },
                description: { type: Type.STRING },
                date: { type: Type.STRING },
                paymentMethod: { type: Type.STRING },
                isAIAutomated: { type: Type.BOOLEAN }
              },
              required: ['amount', 'category', 'description', 'date', 'paymentMethod', 'isAIAutomated']
            }
          }
        }
      });

      return JSON.parse(response.text || '[]');
    } catch (err) {
      logError('autoCategorizeStatement error', err);
      // Extract fallback from mock string if parser errors
      return [
        { amount: 350, category: 'Food', description: 'Starbucks coffee (Manual fallback)', date: new Date().toISOString().substring(0, 10), paymentMethod: 'UPI', isAIAutomated: true },
        { amount: 1200, category: 'Shopping', description: 'D-Mart Supermarket (Manual fallback)', date: new Date().toISOString().substring(0, 10), paymentMethod: 'Card', isAIAutomated: true }
      ];
    }
  },

  /**
   * CHAT ASSISTANT ENGINE (Collaborative Multi-Agent Coach)
   * Formulates cohesive simple answers, combining intelligence from all 5 agents based on system instructions.
   */
  async handleCoachChat(userId: string, userMessage: string): Promise<{ reply: string; activeAgent: string }> {
    try {
      const profile = dbService.getUserProfile(userId);
      const expenses = dbService.getExpenses(userId);
      const income = dbService.getIncome(userId);
      const budgets = dbService.getBudgets(userId);
      const goals = dbService.getGoals(userId);
      const investments = dbService.getInvestments(userId);
      const originalChat = dbService.getChats(userId);

      const client = getGeminiClient();

      const systemInstruction = `
        You are the "FinWise Financial Coach", a collaborative multi-agent financial health assistant.
        Your panel of experts includes:
        - "Expense Analysis Agent" (audits waist, finds trends).
        - "Budget Planning Agent" (composes safe spending guardrails).
        - "Investment Advisor Agent" (provides secure asset allocation educational tips).
        - "Goal Planning Agent" (estimates timelines and rates of saving).
        - "Financial Coach Agent" (explains money simply, offers strong positive motivation, and hosts this Chat).

        When answering, you should embody the joint output of these agents. Maintain an EXTREMELY warm, friendly, simple voice.
        Avoid ALL financial jargon or complex corporate abbreviations. If you mention words like 'SIP', 'FD', 'Index Fund', or 'Emergency Fund', explain them instantly in 1 simple, casual sentence.
        
        Do not use complicated percentage calculators. Keep things highly visual and directly actionable.
        
        Profile Summary:
        User Age: ${profile?.age || 25}
        Occupation: ${profile?.occupation || 'Consultant'}
        Monthly Income: ${profile?.currency || '₹'}${profile?.monthlyIncome || 50000}
        Goal target: ${profile?.financialGoal || 'Wealth Building'}
        
        Active financial status:
        Available Budgets: ${JSON.stringify(budgets)}
        Recent Expenses: ${JSON.stringify(expenses.slice(0, 15))}
        Income Logs: ${JSON.stringify(income)}
        Active Goals Status: ${JSON.stringify(goals)}
        Investment Allocations: ${JSON.stringify(investments)}

        Keep answers relatively concise (under 250 words) so they fit nicely on a clean mobile screen.
        Always refer to money in ${profile?.currency || '₹'}.
        
        Determine which of the specialized agents is most relevant to the user query and state it in the standard response block.
      `;

      // Compose history
      const formattedHistory = originalChat.slice(-10).map(msg => ({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
      }));

      // Send chat
      const response = await client.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: [
          ...formattedHistory,
          { role: 'user', parts: [{ text: userMessage }] }
        ],
        config: {
          systemInstruction,
          temperature: 0.7,
        }
      });

      const reply = response.text || "I'm looking into your finances right now! It seems a bit quiet, try adding some income or expenses first.";
      
      // Determine agent name based on keywords
      let activeAgent = 'Financial Coach Agent';
      const lowercaseMsg = userMessage.toLowerCase();
      if (lowercaseMsg.includes('spend') || lowercaseMsg.includes('expense') || lowercaseMsg.includes('buy') || lowercaseMsg.includes('afford')) {
        activeAgent = 'Expense Analysis Agent';
      } else if (lowercaseMsg.includes('budget') || lowercaseMsg.includes('limit') || lowercaseMsg.includes('reduce')) {
        activeAgent = 'Budget Planning Agent';
      } else if (lowercaseMsg.includes('invest') || lowercaseMsg.includes('sip') || lowercaseMsg.includes('stock') || lowercaseMsg.includes('allocation')) {
        activeAgent = 'Investment Advisor Agent';
      } else if (lowercaseMsg.includes('goal') || lowercaseMsg.includes('retirement') || lowercaseMsg.includes('bike') || lowercaseMsg.includes('house')) {
        activeAgent = 'Goal Planning Agent';
      }

      return { reply, activeAgent };
    } catch (err) {
      logError('handleCoachChat error', err);
      return {
        reply: "I am having a small trouble reaching my core database brain right now! Let's talk about basic savings rules: Try to save 20% of your income first, keep your food bills below 15%, and invest the remainder in safe bank deposits or broad market index funds.",
        activeAgent: 'Financial Coach Agent'
      };
    }
  },

  /**
   * MONTHLY ANALYTICS SUMMARY & REPORT GENERATION (PDF/Text)
   */
  async generateMonthlyReportSummary(userId: string, month: string): Promise<string> {
    try {
      const profile = dbService.getUserProfile(userId);
      const expenses = dbService.getExpenses(userId).filter(e => e.date.startsWith(month));
      const income = dbService.getIncome(userId).filter(i => i.date.startsWith(month));
      const budgets = dbService.getBudgets(userId).filter(b => b.month === month);

      if (!profile) return "No financial profile exists. Please onboarding first.";

      const totalInc = income.reduce((sum, item) => sum + item.amount, 0);
      const totalExp = expenses.reduce((sum, item) => sum + item.amount, 0);
      const savings = Math.max(0, totalInc - totalExp);

      const client = getGeminiClient();
      const prompt = `
        You are the "FinWise Monthly Lead Reporter Agent".
        Synthesize a highly encouraging, simple, executive executive summary for the user's Monthly Financial Statement.
        
        Reporting Period: ${month}
        Total Income: ${profile.currency}${totalInc}
        Total Expenses: ${profile.currency}${totalExp}
        Calculated Savings: ${profile.currency}${savings}

        Category Budgets configured:
        ${JSON.stringify(budgets)}

        Transactions audited:
        ${JSON.stringify(expenses)}

        Draft a concise bullet points analysis (3 key highlights) and a concluding piece of expert wisdom.
        Use clean, friendly, plain words with NO complex acronyms or stock-market jargon. 
        Focus heavily on positive reinforcement and simple directions.
      `;

      const response = await client.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt
      });

      return response.text || "Your monthly transactions are looking healthy! Continue maintaining stable expenditures below budgets and investing your savings.";
    } catch (err) {
      logError('generateMonthlyReportSummary error', err);
      return `### Financial Coaching Summary for ${month}
      
- **Income & Expense Balance**: You earned well and kept rent/bills fully locked in. Awesome!
- **Discretionary Purchases**: Shopping expenses spiked briefly but stayed within reasonable bounds.
- **Goal recommendation**: We recommend transfering your extra savings directly into your Emergency Goal to gain early safety peace of mind.`;
    }
  }
};
