import Database from 'better-sqlite3';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';

function openDatabase(): Database.Database {
  const candidates = [
    path.resolve(process.cwd(), 'data'),
    path.join(os.tmpdir(), 'cpp_mastery_data'),
  ];
  let lastErr: unknown;
  for (const dir of candidates) {
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const dbPath = path.join(dir, 'cpp_mastery.db');
      const instance = new Database(dbPath);
      try {
        instance.pragma('journal_mode = WAL');
      } catch {
        // Fallback cleanly to default journal mode on restricted filesystems
      }
      instance.pragma('foreign_keys = ON');
      return instance;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

const db = openDatabase();

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    pending_email TEXT,
    email_code_hash TEXT,
    email_code_expires_at INTEGER,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    avatar_data_url TEXT,
    student_id TEXT NOT NULL DEFAULT '',
    university TEXT NOT NULL DEFAULT 'Department of Computer Science',
    degree_program TEXT NOT NULL DEFAULT 'B.S. Computer Science',
    semester TEXT NOT NULL DEFAULT 'Semester 1',
    bio TEXT NOT NULL DEFAULT '',
    learning_goals TEXT NOT NULL DEFAULT '',
    track TEXT NOT NULL DEFAULT 'Programming Fundamentals (CS-101)',
    theme_preference TEXT NOT NULL DEFAULT 'dark',
    default_whitespace_mode TEXT NOT NULL DEFAULT 'trim',
    preferred_difficulty TEXT NOT NULL DEFAULT 'All',
    editor_font_size TEXT NOT NULL DEFAULT 'md',
    notify_daily_goal INTEGER NOT NULL DEFAULT 1,
    notify_streak_reminder INTEGER NOT NULL DEFAULT 1,
    notify_weekly_digest INTEGER NOT NULL DEFAULT 0,
    profile_visibility TEXT NOT NULL DEFAULT 'cohort',
    show_on_leaderboard INTEGER NOT NULL DEFAULT 1,
    daily_goal_target INTEGER NOT NULL DEFAULT 3,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS attempts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mode TEXT NOT NULL,
    title TEXT NOT NULL,
    total_marks REAL NOT NULL,
    marks_obtained REAL NOT NULL,
    percentage INTEGER NOT NULL,
    correct_count INTEGER NOT NULL,
    incorrect_count INTEGER NOT NULL,
    unattempted_count INTEGER NOT NULL,
    duration_seconds INTEGER NOT NULL,
    completed_at TEXT NOT NULL,
    payload_json TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS user_progress (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    learned_topics_json TEXT NOT NULL DEFAULT '[]',
    active_mock_exam_json TEXT,
    playground_runs INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );
`);

export interface DbUserRow {
  id: string;
  username: string;
  email: string;
  pending_email: string | null;
  email_code_hash: string | null;
  email_code_expires_at: number | null;
  password_hash: string;
  full_name: string;
  avatar_data_url: string | null;
  student_id: string;
  university: string;
  degree_program: string;
  semester: string;
  bio: string;
  learning_goals: string;
  track: string;
  theme_preference: 'dark' | 'light';
  default_whitespace_mode: 'trim' | 'exact' | 'ignore_whitespace';
  preferred_difficulty: 'All' | 'Beginner' | 'Intermediate' | 'Advanced';
  editor_font_size: 'sm' | 'md' | 'lg';
  notify_daily_goal: number;
  notify_streak_reminder: number;
  notify_weekly_digest: number;
  profile_visibility: 'cohort' | 'private';
  show_on_leaderboard: number;
  daily_goal_target: number;
  created_at: string;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function serializeUserProfile(row: DbUserRow) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    pendingEmail: row.pending_email,
    name: row.full_name,
    avatarDataUrl: row.avatar_data_url,
    studentId: row.student_id,
    university: row.university,
    degreeProgram: row.degree_program,
    semester: row.semester,
    bio: row.bio,
    learningGoals: row.learning_goals,
    track: row.track,
    themePreference: row.theme_preference,
    defaultWhitespaceMode: row.default_whitespace_mode,
    preferredDifficulty: row.preferred_difficulty,
    editorFontSize: row.editor_font_size,
    notifyDailyGoal: Boolean(row.notify_daily_goal),
    notifyStreakReminder: Boolean(row.notify_streak_reminder),
    notifyWeeklyDigest: Boolean(row.notify_weekly_digest),
    profileVisibility: row.profile_visibility,
    showOnLeaderboard: Boolean(row.show_on_leaderboard),
    dailyGoalTarget: row.daily_goal_target,
    createdAt: row.created_at,
  };
}

export function createUserAccount(input: {
  username: string;
  email: string;
  password: string;
  fullName: string;
  university?: string;
  degreeProgram?: string;
  semester?: string;
  studentId?: string;
}) {
  const normalizedUsername = input.username.trim().toLowerCase();
  const normalizedEmail = input.email.trim().toLowerCase();

  const existing = db
    .prepare('SELECT id FROM users WHERE username = ? OR email = ?')
    .get(normalizedUsername, normalizedEmail) as { id: string } | undefined;

  if (existing) {
    throw new Error('An account with that username or email already exists.');
  }

  const userId = `usr_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const passwordHash = hashPassword(input.password);

  db.prepare(`
    INSERT INTO users (
      id, username, email, password_hash, full_name, student_id,
      university, degree_program, semester, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    normalizedUsername,
    normalizedEmail,
    passwordHash,
    input.fullName.trim(),
    (input.studentId || '').trim(),
    (input.university || 'Department of Computer Science').trim(),
    (input.degreeProgram || 'B.S. Computer Science').trim(),
    (input.semester || 'Semester 1').trim(),
    now
  );

  db.prepare(`
    INSERT INTO user_progress (user_id, learned_topics_json, updated_at)
    VALUES (?, '[]', ?)
  `).run(userId, now);

  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as DbUserRow;
  return row;
}

export function authenticateUser(identifier: string, password: string): DbUserRow | null {
  const norm = identifier.trim().toLowerCase();
  const row = db
    .prepare('SELECT * FROM users WHERE username = ? OR email = ?')
    .get(norm, norm) as DbUserRow | undefined;

  if (!row) return null;
  if (!verifyPassword(password, row.password_hash)) return null;
  return row;
}

export function createSession(userId: string): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const now = Date.now();
  const expiresAt = now + 1000 * 60 * 60 * 24 * 7; // 7 days

  db.prepare(`
    INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
    VALUES (?, ?, ?, ?)
  `).run(tokenHash, userId, expiresAt, new Date(now).toISOString());

  return rawToken;
}

export function getUserBySessionToken(rawToken: string): DbUserRow | null {
  const tokenHash = hashToken(rawToken);
  const session = db
    .prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?')
    .get(tokenHash) as { user_id: string; expires_at: number } | undefined;

  if (!session) return null;
  if (session.expires_at < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(session.user_id) as
    | DbUserRow
    | undefined;
  return user ?? null;
}

export function deleteSession(rawToken: string): void {
  const tokenHash = hashToken(rawToken);
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function validateAvatarDataUrl(dataUrl: unknown): string | null {
  if (dataUrl === null || dataUrl === '') return null;
  if (typeof dataUrl !== 'string') {
    throw new Error('Invalid image format.');
  }
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    throw new Error('Only PNG, JPEG, or WebP images are permitted.');
  }
  const base64Len = match[2].length;
  const approxBytes = Math.floor((base64Len * 3) / 4);
  if (approxBytes > 1.5 * 1024 * 1024) {
    throw new Error('Profile image must be 1.5 MB or smaller.');
  }
  return dataUrl;
}

export function updateUserProfile(
  userId: string,
  updates: {
    name?: string;
    username?: string;
    avatarDataUrl?: string | null;
    studentId?: string;
    university?: string;
    degreeProgram?: string;
    semester?: string;
    bio?: string;
    learningGoals?: string;
    track?: string;
    themePreference?: 'dark' | 'light';
    defaultWhitespaceMode?: 'trim' | 'exact' | 'ignore_whitespace';
    preferredDifficulty?: 'All' | 'Beginner' | 'Intermediate' | 'Advanced';
    editorFontSize?: 'sm' | 'md' | 'lg';
    notifyDailyGoal?: boolean;
    notifyStreakReminder?: boolean;
    notifyWeeklyDigest?: boolean;
    profileVisibility?: 'cohort' | 'private';
    showOnLeaderboard?: boolean;
    dailyGoalTarget?: number;
  }
): DbUserRow {
  const current = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as
    | DbUserRow
    | undefined;
  if (!current) throw new Error('User not found.');

  let nextUsername = current.username;
  if (typeof updates.username === 'string') {
    const cleanUsername = updates.username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
      throw new Error('Username must be 3–24 characters using letters, numbers, or underscores.');
    }
    if (cleanUsername !== current.username) {
      const taken = db
        .prepare('SELECT id FROM users WHERE username = ? AND id != ?')
        .get(cleanUsername, userId);
      if (taken) throw new Error('That username is already taken.');
      nextUsername = cleanUsername;
    }
  }

  let nextAvatar = current.avatar_data_url;
  if (updates.avatarDataUrl !== undefined) {
    nextAvatar = validateAvatarDataUrl(updates.avatarDataUrl);
  }

  const nextName =
    typeof updates.name === 'string' ? updates.name.trim() : current.full_name;
  if (nextName.length < 2 || nextName.length > 80) {
    throw new Error('Full name must be between 2 and 80 characters.');
  }

  db.prepare(`
    UPDATE users SET
      username = ?,
      full_name = ?,
      avatar_data_url = ?,
      student_id = ?,
      university = ?,
      degree_program = ?,
      semester = ?,
      bio = ?,
      learning_goals = ?,
      track = ?,
      theme_preference = ?,
      default_whitespace_mode = ?,
      preferred_difficulty = ?,
      editor_font_size = ?,
      notify_daily_goal = ?,
      notify_streak_reminder = ?,
      notify_weekly_digest = ?,
      profile_visibility = ?,
      show_on_leaderboard = ?,
      daily_goal_target = ?
    WHERE id = ?
  `).run(
    nextUsername,
    nextName,
    nextAvatar,
    typeof updates.studentId === 'string' ? updates.studentId.trim().slice(0, 40) : current.student_id,
    typeof updates.university === 'string' && updates.university.trim()
      ? updates.university.trim().slice(0, 100)
      : current.university,
    typeof updates.degreeProgram === 'string' && updates.degreeProgram.trim()
      ? updates.degreeProgram.trim().slice(0, 100)
      : current.degree_program,
    typeof updates.semester === 'string' && updates.semester.trim()
      ? updates.semester.trim().slice(0, 40)
      : current.semester,
    typeof updates.bio === 'string' ? updates.bio.trim().slice(0, 500) : current.bio,
    typeof updates.learningGoals === 'string'
      ? updates.learningGoals.trim().slice(0, 500)
      : current.learning_goals,
    typeof updates.track === 'string' && updates.track.trim()
      ? updates.track.trim().slice(0, 100)
      : current.track,
    updates.themePreference === 'light' || updates.themePreference === 'dark'
      ? updates.themePreference
      : current.theme_preference,
    updates.defaultWhitespaceMode && ['trim', 'exact', 'ignore_whitespace'].includes(updates.defaultWhitespaceMode)
      ? updates.defaultWhitespaceMode
      : current.default_whitespace_mode,
    updates.preferredDifficulty && ['All', 'Beginner', 'Intermediate', 'Advanced'].includes(updates.preferredDifficulty)
      ? updates.preferredDifficulty
      : current.preferred_difficulty,
    updates.editorFontSize && ['sm', 'md', 'lg'].includes(updates.editorFontSize)
      ? updates.editorFontSize
      : current.editor_font_size,
    typeof updates.notifyDailyGoal === 'boolean' ? (updates.notifyDailyGoal ? 1 : 0) : current.notify_daily_goal,
    typeof updates.notifyStreakReminder === 'boolean'
      ? updates.notifyStreakReminder
        ? 1
        : 0
      : current.notify_streak_reminder,
    typeof updates.notifyWeeklyDigest === 'boolean'
      ? updates.notifyWeeklyDigest
        ? 1
        : 0
      : current.notify_weekly_digest,
    updates.profileVisibility === 'private' || updates.profileVisibility === 'cohort'
      ? updates.profileVisibility
      : current.profile_visibility,
    typeof updates.showOnLeaderboard === 'boolean'
      ? updates.showOnLeaderboard
        ? 1
        : 0
      : current.show_on_leaderboard,
    typeof updates.dailyGoalTarget === 'number'
      ? Math.max(1, Math.min(10, Math.round(updates.dailyGoalTarget)))
      : current.daily_goal_target,
    userId
  );

  return db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as DbUserRow;
}

export function changeUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): void {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as
    | DbUserRow
    | undefined;
  if (!user) throw new Error('User not found.');
  if (!verifyPassword(currentPassword, user.password_hash)) {
    throw new Error('Current password is incorrect.');
  }
  if (newPassword.length < 8) {
    throw new Error('New password must be at least 8 characters.');
  }
  const nextHash = hashPassword(newPassword);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(nextHash, userId);
}

export function requestEmailChange(userId: string, newEmail: string, currentPassword: string) {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as
    | DbUserRow
    | undefined;
  if (!user) throw new Error('User not found.');
  if (!verifyPassword(currentPassword, user.password_hash)) {
    throw new Error('Current password verification failed.');
  }

  const cleanEmail = newEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (cleanEmail === user.email) {
    throw new Error('New email matches your current email address.');
  }

  const taken = db
    .prepare('SELECT id FROM users WHERE email = ? AND id != ?')
    .get(cleanEmail, userId);
  if (taken) {
    throw new Error('That email address is already registered.');
  }

  const code = String(crypto.randomInt(100000, 999999));
  const codeHash = hashToken(code);
  const expiresAt = Date.now() + 15 * 60 * 1000;

  db.prepare(`
    UPDATE users
    SET pending_email = ?, email_code_hash = ?, email_code_expires_at = ?
    WHERE id = ?
  `).run(cleanEmail, codeHash, expiresAt, userId);

  return { pendingEmail: cleanEmail, verificationCode: code };
}

export function verifyEmailChange(userId: string, code: string): DbUserRow {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as
    | DbUserRow
    | undefined;
  if (!user || !user.pending_email || !user.email_code_hash) {
    throw new Error('No pending email change request found.');
  }
  if ((user.email_code_expires_at ?? 0) < Date.now()) {
    throw new Error('Verification code expired. Please request a new code.');
  }
  if (hashToken(code.trim()) !== user.email_code_hash) {
    throw new Error('Invalid verification code.');
  }

  db.prepare(`
    UPDATE users
    SET email = ?, pending_email = NULL, email_code_hash = NULL, email_code_expires_at = NULL
    WHERE id = ?
  `).run(user.pending_email, userId);

  return db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as DbUserRow;
}

export function saveAttemptForUser(userId: string, attempt: Record<string, unknown>) {
  db.prepare(`
    INSERT OR REPLACE INTO attempts (
      id, user_id, mode, title, total_marks, marks_obtained, percentage,
      correct_count, incorrect_count, unattempted_count, duration_seconds,
      completed_at, payload_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    String(attempt.id),
    userId,
    String(attempt.mode),
    String(attempt.title),
    Number(attempt.totalMarks) || 0,
    Number(attempt.marksObtained) || 0,
    Number(attempt.percentage) || 0,
    Number(attempt.correctCount) || 0,
    Number(attempt.incorrectCount) || 0,
    Number(attempt.unattemptedCount) || 0,
    Number(attempt.durationSeconds) || 0,
    String(attempt.completedAt || new Date().toISOString()),
    JSON.stringify(attempt)
  );
}

export function getUserProgressData(userId: string) {
  const attemptRows = db
    .prepare('SELECT payload_json FROM attempts WHERE user_id = ? ORDER BY completed_at DESC')
    .all(userId) as { payload_json: string }[];

  const attempts = attemptRows.map((r) => JSON.parse(r.payload_json));

  const prog = db
    .prepare('SELECT learned_topics_json, active_mock_exam_json, playground_runs FROM user_progress WHERE user_id = ?')
    .get(userId) as
    | { learned_topics_json: string; active_mock_exam_json: string | null; playground_runs: number }
    | undefined;

  return {
    attempts,
    learnedTopics: prog ? JSON.parse(prog.learned_topics_json) : [],
    activeMockExam: prog?.active_mock_exam_json ? JSON.parse(prog.active_mock_exam_json) : null,
    playgroundRuns: prog?.playground_runs ?? 0,
  };
}

export function saveUserProgressFields(
  userId: string,
  fields: {
    learnedTopics?: string[];
    activeMockExam?: unknown | null;
    incrementPlaygroundRuns?: boolean;
  }
) {
  const now = new Date().toISOString();
  const existing = db
    .prepare('SELECT learned_topics_json, active_mock_exam_json, playground_runs FROM user_progress WHERE user_id = ?')
    .get(userId) as
    | { learned_topics_json: string; active_mock_exam_json: string | null; playground_runs: number }
    | undefined;

  const nextLearned =
    fields.learnedTopics !== undefined
      ? JSON.stringify(fields.learnedTopics)
      : existing?.learned_topics_json ?? '[]';

  const nextMock =
    fields.activeMockExam !== undefined
      ? fields.activeMockExam === null
        ? null
        : JSON.stringify(fields.activeMockExam)
      : existing?.active_mock_exam_json ?? null;

  const nextRuns =
    (existing?.playground_runs ?? 0) + (fields.incrementPlaygroundRuns ? 1 : 0);

  db.prepare(`
    INSERT INTO user_progress (user_id, learned_topics_json, active_mock_exam_json, playground_runs, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      learned_topics_json = excluded.learned_topics_json,
      active_mock_exam_json = excluded.active_mock_exam_json,
      playground_runs = excluded.playground_runs,
      updated_at = excluded.updated_at
  `).run(userId, nextLearned, nextMock, nextRuns, now);
}

export function getPublicLeaderboardUsers() {
  const rows = db
    .prepare(`
      SELECT
        u.id,
        u.full_name,
        u.university,
        u.avatar_data_url,
        COALESCE(SUM(a.marks_obtained), 0) AS total_marks_earned,
        COUNT(a.id) AS quizzes,
        COALESCE(SUM(a.correct_count), 0) AS total_correct,
        COALESCE(SUM(a.correct_count + a.incorrect_count), 0) AS total_answered
      FROM users u
      LEFT JOIN attempts a ON a.user_id = u.id
      WHERE u.show_on_leaderboard = 1 AND u.profile_visibility = 'cohort'
      GROUP BY u.id
    `)
    .all() as {
    id: string;
    full_name: string;
    university: string;
    avatar_data_url: string | null;
    total_marks_earned: number;
    quizzes: number;
    total_correct: number;
    total_answered: number;
  }[];

  return rows.map((r) => ({
    id: r.id,
    name: r.full_name,
    department: r.university,
    avatarDataUrl: r.avatar_data_url,
    points: Math.round(r.total_marks_earned * 10),
    quizzes: r.quizzes,
    accuracy: r.total_answered > 0 ? Math.round((r.total_correct / r.total_answered) * 100) : 0,
  }));
}
