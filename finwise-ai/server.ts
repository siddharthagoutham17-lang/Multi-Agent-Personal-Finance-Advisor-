import express, { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { dbService } from './server/dbService';
import { agentSystem } from './server/agentSystem';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  const port = 3000;

  // Body parser limit increased for statement uploads
  app.use(express.json({ limit: '10mb' }));

  // Helper validation middleware for user id
  const getUserId = (req: Request) => {
    return (req.headers['x-user-id'] as string) || 'demo_user';
  };

  // --- API ROUTES ---

  // User Profile Endpoints
  app.get('/api/profile', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const demoQuery = req.query.demo === 'true';

    let profile = dbService.getUserProfile(userId);
    
    if (!profile && (userId === 'demo_user' || demoQuery)) {
      profile = dbService.setupDemoUser(userId);
    }
    
    res.json({ profile });
  });

  app.post('/api/profile', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const updated = dbService.updateUserProfile(userId, req.body);
    res.json({ profile: updated });
  });

  // Setup Demo User directly
  app.post('/api/profile/setup-demo', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const profile = dbService.setupDemoUser(userId);
    res.json({ profile, message: 'Demo environment bootstrapped successfully.' });
  });

  // Expense Endpoints
  app.get('/api/expenses', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const expenses = dbService.getExpenses(userId);
    res.json({ expenses });
  });

  app.post('/api/expenses', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const { amount, category, description, date, paymentMethod, isAIAutomated } = req.body;

    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      res.status(400).json({ error: 'Valid positive amount is required.' });
      return;
    }
    if (!category || !date) {
      res.status(400).json({ error: 'Category and valid date are required.' });
      return;
    }

    const newExpense = dbService.addExpense(userId, {
      amount: Number(amount),
      category,
      description: description || 'Expense transaction',
      date,
      paymentMethod: paymentMethod || 'Cash',
      isAIAutomated: !!isAIAutomated
    });

    res.json({ expense: newExpense });
  });

  app.delete('/api/expenses/:id', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const success = dbService.deleteExpense(userId, req.params.id);
    res.json({ success });
  });

  // Statements upload parses statement using Gemini and commits parsed elements directly
  app.post('/api/analyze-statement', async (req: Request, res: Response) => {
    const userId = getUserId(req);
    const { statementText } = req.body;

    if (!statementText || statementText.trim().length === 0) {
      res.status(400).json({ error: 'No statement text found.' });
      return;
    }

    try {
      const parsedExpenses = await agentSystem.autoCategorizeStatement(statementText);
      const inserted: any[] = [];
      
      parsedExpenses.forEach(exp => {
        const added = dbService.addExpense(userId, exp);
        inserted.push(added);
      });

      // Insert an automated alert about the statement import
      dbService.addAlert(userId, {
        title: 'Import statement complete',
        description: `Successfully analyzed and auto-categorized ${inserted.length} transactions straight into your dashboard.`,
        type: 'reminder'
      });

      res.json({ success: true, count: inserted.length, expenses: inserted });
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: 'AI failed parsing the statement. Make sure GEMINI_API_KEY is active.' });
    }
  });

  // Income Endpoints
  app.get('/api/income', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const income = dbService.getIncome(userId);
    res.json({ income });
  });

  app.post('/api/income', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const { amount, source, description, date } = req.body;

    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      res.status(400).json({ error: 'Valid positive income amount is required.' });
      return;
    }

    const newIncome = dbService.addIncome(userId, {
      amount: Number(amount),
      source: source || 'Income Source',
      description: description || '',
      date: date || new Date().toISOString().substring(0, 10)
    });

    res.json({ income: newIncome });
  });

  app.delete('/api/income/:id', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const success = dbService.deleteIncome(userId, req.params.id);
    res.json({ success });
  });

  // Budgets Endpoints
  app.get('/api/budgets', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const budgets = dbService.getBudgets(userId);
    res.json({ budgets });
  });

  app.post('/api/budgets', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const { category, limit, month } = req.body;

    if (!category || limit === undefined || isNaN(Number(limit)) || Number(limit) < 0) {
      res.status(400).json({ error: 'Valid category and positive spending limit is required.' });
      return;
    }

    const saved = dbService.saveBudget(userId, {
      category,
      limit: Number(limit),
      month: month || new Date().toISOString().substring(0, 7)
    });

    res.json({ budget: saved });
  });

  // AI Suggest budgets endpoint
  app.get('/api/budgets/suggest', async (req: Request, res: Response) => {
    const userId = getUserId(req);
    try {
      const suggestions = await agentSystem.suggestCategoryBudgets(userId);
      res.json({ suggestions });
    } catch (err) {
      res.status(500).json({ error: 'Failed generating budget models.' });
    }
  });

  // Goal Tracker Endpoints
  app.get('/api/goals', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const goals = dbService.getGoals(userId);
    res.json({ goals });
  });

  app.post('/api/goals', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const { id, title, targetAmount, currentAmount, targetDate } = req.body;

    if (!title || !targetAmount || isNaN(Number(targetAmount)) || Number(targetAmount) <= 0) {
      res.status(400).json({ error: 'Valid goal title and positive target amounts are required.' });
      return;
    }

    const saved = dbService.saveGoal(userId, {
      id,
      title,
      targetAmount: Number(targetAmount),
      currentAmount: Number(currentAmount || 0),
      targetDate: targetDate || new Date(Date.now() + 31536000000).toISOString().substring(0, 10) // 1 year default
    });

    res.json({ goal: saved });
  });

  app.delete('/api/goals/:id', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const success = dbService.deleteGoal(userId, req.params.id);
    res.json({ success });
  });

  // Investments Planner Endpoints
  app.get('/api/investments', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const investments = dbService.getInvestments(userId);
    res.json({ investments });
  });

  app.post('/api/investments/generate', async (req: Request, res: Response) => {
    const userId = getUserId(req);
    const { riskLevel } = req.body;

    if (!riskLevel) {
      res.status(400).json({ error: 'Risk level Conservative, Moderate, or Aggressive is required.' });
      return;
    }

    try {
      const generated = await agentSystem.generateInvestmentPlan(userId, riskLevel);
      dbService.saveInvestments(userId, generated);
      res.json({ investments: generated });
    } catch (err) {
      res.status(500).json({ error: 'Investment modeling agent failed.' });
    }
  });

  // Chat System Endpoints
  app.get('/api/chats', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const chats = dbService.getChats(userId);
    res.json({ chats });
  });

  app.post('/api/chats', async (req: Request, res: Response) => {
    const userId = getUserId(req);
    const { text } = req.body;

    if (!text || text.trim().length === 0) {
      res.status(400).json({ error: 'Text prompt message cannot be empty.' });
      return;
    }

    // Save User message
    const userMsg = dbService.addChatMessage(userId, {
      sender: 'user',
      text
    });

    try {
      const aiResponse = await agentSystem.handleCoachChat(userId, text);
      const coachMsg = dbService.addChatMessage(userId, {
        sender: 'assistant',
        agentType: aiResponse.activeAgent.split(' ')[0] as any, // "Coach", "Analyzer", "Planner"
        text: aiResponse.reply
      });

      res.json({ userMsg, coachMsg });
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: 'AI coaching engine offline.' });
    }
  });

  app.post('/api/chats/clear', (req: Request, res: Response) => {
    const userId = getUserId(req);
    dbService.clearChat(userId);
    res.json({ success: true, chats: dbService.getChats(userId) });
  });

  // Smart Alerts
  app.get('/api/alerts', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const alerts = dbService.getAlerts(userId);
    res.json({ alerts });
  });

  app.post('/api/alerts/read', (req: Request, res: Response) => {
    const userId = getUserId(req);
    dbService.markAlertsAsRead(userId);
    res.json({ success: true });
  });

  // Strategic AI Insights
  app.get('/api/insights', async (req: Request, res: Response) => {
    const userId = getUserId(req);
    try {
      const insights = await agentSystem.analyzeExpenses(userId);
      res.json({ insights });
    } catch (err) {
      res.status(500).json({ error: 'Multi-agent analysis failed.' });
    }
  });

  // Monthly Report Generator
  app.get('/api/reports', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const reports = dbService.getReports(userId);
    res.json({ reports });
  });

  app.post('/api/reports/generate', async (req: Request, res: Response) => {
    const userId = getUserId(req);
    const { month } = req.body;

    const selectedMonth = month || new Date().toISOString().substring(0, 7); // e.g. YYYY-MM
    try {
      const expenses = dbService.getExpenses(userId).filter(e => e.date.startsWith(selectedMonth));
      const income = dbService.getIncome(userId).filter(i => i.date.startsWith(selectedMonth));
      const budgets = dbService.getBudgets(userId).filter(b => b.month === selectedMonth);

      const incomeSummary = income.reduce((sum, item) => sum + item.amount, 0);
      const expenseSummary = expenses.reduce((sum, item) => sum + item.amount, 0);
      const savingsSummary = Math.max(0, incomeSummary - expenseSummary);

      const aiText = await agentSystem.generateMonthlyReportSummary(userId, selectedMonth);

      const budgetPerformance = budgets.map(b => {
        let status: 'Healthy' | 'Near Limit' | 'Over Budget' = 'Healthy';
        const ratio = b.spent / (b.limit || 1);
        if (ratio >= 1.0) status = 'Over Budget';
        else if (ratio >= 0.8) status = 'Near Limit';

        return {
          category: b.category,
          limit: b.limit,
          spent: b.spent,
          status
        };
      });

      const report = {
        id: 'rep_' + Math.random().toString(36).substr(2, 9),
        userId,
        month: selectedMonth,
        incomeSummary,
        expenseSummary,
        savingsSummary,
        budgetPerformance,
        aiAgentRecommendations: aiText,
        generatedAt: new Date().toISOString()
      };

      dbService.saveReport(userId, report);

      // Create standard alert
      dbService.addAlert(userId, {
        title: `Financial health report ready`,
        description: `Multi-agent analytics compiled a detailed review of your ${selectedMonth} performance.`,
        type: 'reminder'
      });

      res.json({ success: true, report });
    } catch (err) {
      res.status(500).json({ error: 'Report creation failed.' });
    }
  });


  // --- ENVIRONMENT MIDDLEWARE ---

  if (process.env.NODE_ENV === 'production') {
    // Serve production static UI assets directly
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    // In development mode: inject Vite dev environment middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });

    app.use(vite.middlewares);
    
    // Serve index.html globally for fallbacks
    app.use('*', async (req: Request, res: Response, next: NextFunction) => {
      const url = req.originalUrl;
      try {
        let template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  }

  app.listen(port, () => {
    console.log(`[FinWise AI] Live & Listening on port ${port}`);
    console.log(`[Vite Mode] Running under dev-proxy orchestration...`);
  });
}

startServer().catch((err) => {
  console.error('[FinWise Startup Crash]', err);
  process.exit(1);
});
