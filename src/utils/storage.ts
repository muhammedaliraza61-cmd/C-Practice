import { ActiveMockExamState, AssessmentAttempt, TopicId, UserProfile } from '../types';

const KEYS = {
  attempts: 'cpp_mastery_attempts_v1',
  profile: 'cpp_mastery_profile_v2',
  legacyProfile: 'cpp_mastery_profile_v1',
  activeMock: 'cpp_mastery_active_mock_v1',
  learnedTopics: 'cpp_mastery_learned_topics_v1',
  playgroundRuns: 'cpp_mastery_playground_runs_v1',
};

export const DEFAULT_PROFILE: UserProfile = {
  username: 'guest_learner',
  email: '',
  pendingEmail: null,
  name: 'Alex Morgan',
  avatarDataUrl: null,
  studentId: '',
  university: 'Department of Computer Science',
  degreeProgram: 'B.S. Computer Science',
  semester: 'Semester 1',
  bio: '',
  learningGoals: 'Master C++ control flow, functions, and arrays for CS-101.',
  track: 'Programming Fundamentals (CS-101)',
  themePreference: 'light',
  defaultWhitespaceMode: 'trim',
  preferredDifficulty: 'All',
  editorFontSize: 'md',
  notifyDailyGoal: true,
  notifyStreakReminder: true,
  notifyWeeklyDigest: false,
  profileVisibility: 'cohort',
  showOnLeaderboard: true,
  dailyGoalTarget: 3,
  createdAt: new Date().toISOString(),
};

export function loadAttempts(): AssessmentAttempt[] {
  try {
    const raw = localStorage.getItem(KEYS.attempts);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAttempts(attempts: AssessmentAttempt[]): void {
  try {
    localStorage.setItem(KEYS.attempts, JSON.stringify(attempts));
  } catch {
    // Ignore
  }
}

export function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(KEYS.profile);
    if (raw) {
      return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
    }
    // Migrate non-theme fields from v1 while ensuring Arctic Mint light default
    const legacyRaw = localStorage.getItem(KEYS.legacyProfile);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      const migrated: UserProfile = {
        ...DEFAULT_PROFILE,
        ...parsed,
        themePreference: 'light',
      };
      saveProfile(migrated);
      return migrated;
    }
    return DEFAULT_PROFILE;
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(KEYS.profile, JSON.stringify(profile));
  } catch {
    // Ignore
  }
}

export function loadActiveMockExam(): ActiveMockExamState | null {
  try {
    const raw = localStorage.getItem(KEYS.activeMock);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveActiveMockExam(state: ActiveMockExamState | null): void {
  try {
    if (!state) {
      localStorage.removeItem(KEYS.activeMock);
    } else {
      localStorage.setItem(KEYS.activeMock, JSON.stringify(state));
    }
  } catch {
    // Ignore
  }
}

export function loadLearnedTopics(): TopicId[] {
  try {
    const raw = localStorage.getItem(KEYS.learnedTopics);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLearnedTopics(topics: TopicId[]): void {
  try {
    localStorage.setItem(KEYS.learnedTopics, JSON.stringify(topics));
  } catch {
    // Ignore
  }
}

export function loadPlaygroundRuns(): number {
  try {
    return Number(localStorage.getItem(KEYS.playgroundRuns) || '0') || 0;
  } catch {
    return 0;
  }
}

export function savePlaygroundRuns(count: number): void {
  try {
    localStorage.setItem(KEYS.playgroundRuns, String(count));
  } catch {
    // Ignore
  }
}

export function clearAllStoredProgress(): void {
  try {
    localStorage.removeItem(KEYS.attempts);
    localStorage.removeItem(KEYS.activeMock);
    localStorage.removeItem(KEYS.learnedTopics);
    localStorage.removeItem(KEYS.playgroundRuns);
  } catch {
    // Ignore
  }
}
