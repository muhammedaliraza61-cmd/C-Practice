import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { QUESTION_MAP } from './src/data/questions.ts';
import { evaluateCppTestCases, executeCppProgram } from './server/cppSandbox.ts';
import {
  authenticateUser,
  changeUserPassword,
  createSession,
  createUserAccount,
  deleteSession,
  getPublicLeaderboardUsers,
  getUserBySessionToken,
  getUserProgressData,
  requestEmailChange,
  saveAttemptForUser,
  saveUserProgressFields,
  serializeUserProfile,
  updateUserProfile,
  verifyEmailChange,
} from './server/db.ts';
import type { DbUserRow } from './server/db.ts';
import { generateAiPracticeQuestion, runAiTutor } from './server/aiTutor.ts';
import type { TutorMode } from './server/aiTutor.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface AuthedRequest extends Request {
  authUser?: DbUserRow;
  authToken?: string;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  const user = getUserBySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
  }
  req.authUser = user;
  req.authToken = token;
  return next();
}

function explainCppCompileError(errMsg: string): string {
  const lower = errMsg.toLowerCase();
  if (lower.includes("expected ';'")) {
    return 'A statement on or just before this line is missing a terminating semicolon (;).';
  }
  if (lower.includes("expected '}'")) {
    return 'There is an opening brace { without a matching closing brace }.';
  }
  if (lower.includes("expected ')'")) {
    return 'A parenthesis ( was opened without a matching closing parenthesis ).';
  }
  if (lower.includes("missing 'int main()'")) {
    return 'Every runnable C++ program requires an `int main()` entry function.';
  }
  if (lower.includes('undeclared')) {
    return 'You referenced a variable or function before declaring its type in the current scope.';
  }
  if (lower.includes('unterminated string')) {
    return 'A double-quoted string literal is missing its closing quotation mark ".';
  }
  if (lower.includes('division by zero') || lower.includes('modulo by zero')) {
    return 'Your program attempted to divide or take modulo by 0 at runtime.';
  }
  if (lower.includes('time limit exceeded')) {
    return 'Execution exceeded the step budget—check your loop condition to ensure it terminates.';
  }
  return 'Inspect the indicated line for syntax, bracket balance, or type mismatches.';
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '3mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'cpp-mastery-platform' });
  });

  // =========================================================================
  // AUTHENTICATION & ACCOUNT ENDPOINTS
  // =========================================================================
  app.post('/api/auth/register', (req, res) => {
    try {
      const {
        username,
        email,
        password,
        fullName,
        university,
        degreeProgram,
        semester,
        studentId,
      } = req.body ?? {};

      if (
        typeof username !== 'string' ||
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        typeof fullName !== 'string'
      ) {
        return res.status(400).json({ error: 'Username, email, full name, and password are required.' });
      }
      if (!/^[a-zA-Z0-9_]{3,24}$/.test(username.trim())) {
        return res.status(400).json({
          error: 'Username must be 3–24 characters using letters, numbers, or underscores.',
        });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return res.status(400).json({ error: 'Please enter a valid email address.' });
      }
      if (password.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      }
      if (fullName.trim().length < 2) {
        return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      }

      const user = createUserAccount({
        username,
        email,
        password,
        fullName,
        university,
        degreeProgram,
        semester,
        studentId,
      });
      const token = createSession(user.id);
      const progress = getUserProgressData(user.id);

      return res.status(201).json({
        token,
        profile: serializeUserProfile(user),
        progress,
      });
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : 'Registration failed.',
      });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    try {
      const { identifier, password } = req.body ?? {};
      if (typeof identifier !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ error: 'Username/email and password are required.' });
      }

      const user = authenticateUser(identifier, password);
      if (!user) {
        return res.status(401).json({ error: 'Invalid username/email or password.' });
      }

      const token = createSession(user.id);
      const progress = getUserProgressData(user.id);

      return res.json({
        token,
        profile: serializeUserProfile(user),
        progress,
      });
    } catch {
      return res.status(500).json({ error: 'Login failed unexpectedly.' });
    }
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    if (req.authToken) {
      deleteSession(req.authToken);
    }
    return res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const progress = getUserProgressData(user.id);
    return res.json({
      profile: serializeUserProfile(user),
      progress,
    });
  });

  // =========================================================================
  // PROFILE & ACCOUNT SETTINGS ENDPOINTS
  // =========================================================================
  app.put('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    try {
      const updated = updateUserProfile(req.authUser!.id, req.body ?? {});
      return res.json({ profile: serializeUserProfile(updated) });
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to update profile.',
      });
    }
  });

  app.post('/api/account/change-password', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { currentPassword, newPassword } = req.body ?? {};
      if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
        return res.status(400).json({ error: 'Current and new passwords are required.' });
      }
      changeUserPassword(req.authUser!.id, currentPassword, newPassword);
      return res.json({ ok: true, message: 'Password updated securely.' });
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to change password.',
      });
    }
  });

  app.post('/api/account/request-email-change', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { newEmail, currentPassword } = req.body ?? {};
      if (typeof newEmail !== 'string' || typeof currentPassword !== 'string') {
        return res.status(400).json({ error: 'New email and current password are required.' });
      }
      const result = requestEmailChange(req.authUser!.id, newEmail, currentPassword);
      return res.json({
        ok: true,
        pendingEmail: result.pendingEmail,
        // Returned for in-app verification confirmation when no external SMTP relay is attached
        verificationCodePreview: result.verificationCode,
      });
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to initiate email change.',
      });
    }
  });

  app.post('/api/account/verify-email-change', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { code } = req.body ?? {};
      if (typeof code !== 'string') {
        return res.status(400).json({ error: 'Verification code is required.' });
      }
      const updated = verifyEmailChange(req.authUser!.id, code);
      return res.json({ profile: serializeUserProfile(updated) });
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : 'Email verification failed.',
      });
    }
  });

  // =========================================================================
  // PROGRESS & ATTEMPTS PERSISTENCE
  // =========================================================================
  app.get('/api/progress', requireAuth, (req: AuthedRequest, res) => {
    const progress = getUserProgressData(req.authUser!.id);
    return res.json(progress);
  });

  app.post('/api/attempts', requireAuth, (req: AuthedRequest, res) => {
    try {
      const attempt = req.body?.attempt;
      if (!attempt || typeof attempt.id !== 'string') {
        return res.status(400).json({ error: 'Invalid assessment attempt payload.' });
      }
      saveAttemptForUser(req.authUser!.id, attempt);
      return res.status(201).json({ ok: true });
    } catch {
      return res.status(500).json({ error: 'Failed to persist assessment attempt.' });
    }
  });

  app.put('/api/progress', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { learnedTopics, activeMockExam, incrementPlaygroundRuns } = req.body ?? {};
      saveUserProgressFields(req.authUser!.id, {
        learnedTopics: Array.isArray(learnedTopics) ? learnedTopics : undefined,
        activeMockExam: activeMockExam !== undefined ? activeMockExam : undefined,
        incrementPlaygroundRuns: Boolean(incrementPlaygroundRuns),
      });
      return res.json({ ok: true });
    } catch {
      return res.status(500).json({ error: 'Failed to save learning progress.' });
    }
  });

  app.get('/api/leaderboard', (_req, res) => {
    try {
      const users = getPublicLeaderboardUsers();
      return res.json({ users });
    } catch {
      return res.status(500).json({ error: 'Failed to load leaderboard.' });
    }
  });

  // =========================================================================
  // SECURE C++ SANDBOX & PLAYGROUND EVALUATION
  // =========================================================================
  app.post('/api/playground/run', (req: AuthedRequest, res) => {
    try {
      const { code, stdin, testCases } = req.body ?? {};
      if (typeof code !== 'string') {
        return res.status(400).json({ error: 'C++ source code is required.' });
      }

      const token = extractBearerToken(req);
      if (token) {
        const user = getUserBySessionToken(token);
        if (user) {
          saveUserProgressFields(user.id, { incrementPlaygroundRuns: true });
        }
      }

      if (Array.isArray(testCases) && testCases.length > 0) {
        const safeCases = testCases.slice(0, 10).map((tc, idx) => ({
          id: String(tc.id || `sample-${idx + 1}`),
          stdin: typeof tc.stdin === 'string' ? tc.stdin.slice(0, 2048) : '',
          expectedOutput:
            typeof tc.expectedOutput === 'string' ? tc.expectedOutput.slice(0, 2048) : '',
        }));
        const evaluation = evaluateCppTestCases(code, safeCases);
        return res.json({
          mode: 'test_cases',
          ...evaluation,
          errorExplanation: evaluation.compileError
            ? explainCppCompileError(evaluation.compileError)
            : undefined,
        });
      }

      const exec = executeCppProgram(code, typeof stdin === 'string' ? stdin.slice(0, 4096) : '');
      const rawError = exec.compileError || exec.runtimeError;
      return res.json({
        mode: 'single',
        ...exec,
        errorExplanation: rawError ? explainCppCompileError(rawError) : undefined,
      });
    } catch {
      return res.status(500).json({ error: 'Playground execution failed.' });
    }
  });

  app.post('/api/evaluate-cpp', (req, res) => {
    try {
      const { questionId, code, mode, customStdin } = req.body ?? {};
      if (typeof questionId !== 'string' || typeof code !== 'string') {
        return res.status(400).json({ error: 'Invalid request payload.' });
      }

      const question = QUESTION_MAP.get(questionId);
      if (!question || question.format !== 'coding_challenge') {
        return res.status(404).json({ error: 'Coding challenge not found.' });
      }

      if (mode === 'custom') {
        const stdin = typeof customStdin === 'string' ? customStdin.slice(0, 2048) : '';
        const exec = executeCppProgram(code, stdin);
        return res.json({
          mode: 'custom',
          compiled: exec.compiled,
          compileError: exec.compileError,
          runtimeError: exec.runtimeError,
          timedOut: exec.timedOut,
          stdout: exec.stdout,
          stepsExecuted: exec.stepsExecuted,
        });
      }

      const casesToRun =
        mode === 'sample'
          ? question.testCases.filter((tc) => !tc.isHidden)
          : question.testCases;

      const evaluation = evaluateCppTestCases(code, casesToRun);
      return res.json({
        mode: mode === 'sample' ? 'sample' : 'submit',
        ...evaluation,
      });
    } catch (err) {
      console.error('Evaluation error:', err);
      return res.status(500).json({ error: 'Evaluation service encountered an unexpected error.' });
    }
  });

  app.post('/api/evaluate-debug', (req, res) => {
    try {
      const { questionId, code } = req.body ?? {};
      if (typeof questionId !== 'string' || typeof code !== 'string') {
        return res.status(400).json({ error: 'Invalid request payload.' });
      }

      const question = QUESTION_MAP.get(questionId);
      if (!question || question.format !== 'debug_code') {
        return res.status(404).json({ error: 'Debug question not found.' });
      }

      const evaluation = evaluateCppTestCases(code, question.testCases);
      return res.json(evaluation);
    } catch (err) {
      console.error('Debug evaluation error:', err);
      return res.status(500).json({ error: 'Debug evaluation failed unexpectedly.' });
    }
  });

  // =========================================================================
  // AI PROGRAMMING ASSISTANT (SERVER-SIDE GEMINI API)
  // =========================================================================
  app.post('/api/ai/tutor', async (req, res) => {
    try {
      const { mode, prompt, code, errorText, topicTitle, studentAnswer, expectedAnswer } =
        req.body ?? {};

      const allowedModes: TutorMode[] = [
        'concept',
        'line_by_line',
        'error',
        'hint',
        'wrong_answer',
      ];
      if (!allowedModes.includes(mode)) {
        return res.status(400).json({ error: 'Invalid AI tutor mode.' });
      }

      const text = await runAiTutor({
        mode,
        prompt: typeof prompt === 'string' ? prompt.slice(0, 4000) : '',
        code: typeof code === 'string' ? code.slice(0, 8000) : undefined,
        errorText: typeof errorText === 'string' ? errorText.slice(0, 2000) : undefined,
        topicTitle: typeof topicTitle === 'string' ? topicTitle.slice(0, 120) : undefined,
        studentAnswer:
          typeof studentAnswer === 'string' ? studentAnswer.slice(0, 1000) : undefined,
        expectedAnswer:
          typeof expectedAnswer === 'string' ? expectedAnswer.slice(0, 1000) : undefined,
      });

      return res.json({ reply: text });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI assistant request failed.';
      const status = msg.includes('GEMINI_API_KEY') ? 503 : 500;
      return res.status(status).json({ error: msg });
    }
  });

  app.post('/api/ai/generate-question', async (req, res) => {
    try {
      const { topicTitle, difficulty } = req.body ?? {};
      if (typeof topicTitle !== 'string' || !topicTitle.trim()) {
        return res.status(400).json({ error: 'Topic title is required.' });
      }
      const validDiff =
        difficulty === 'Beginner' || difficulty === 'Intermediate' || difficulty === 'Advanced'
          ? difficulty
          : 'Intermediate';

      const generated = await generateAiPracticeQuestion({
        topicTitle: topicTitle.slice(0, 120),
        difficulty: validDiff,
      });
      return res.json({ question: generated });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate practice question.';
      const status = msg.includes('GEMINI_API_KEY') ? 503 : 500;
      return res.status(status).json({ error: msg });
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  const hasDistBuild = fs.existsSync(path.join(distDir, 'index.html'));
  const isDevLifecycle = process.env.npm_lifecycle_event === 'dev';
  const useViteDev =
    isDevLifecycle ||
    (process.env.NODE_ENV !== 'production' &&
      process.env.npm_lifecycle_event !== 'start' &&
      !hasDistBuild);

  if (useViteDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`C++ Mastery server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
