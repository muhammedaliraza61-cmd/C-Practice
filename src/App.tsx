import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  Code2,
  Database,
  GraduationCap,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Play,
  Settings,
  Sparkles,
  Sun,
  Terminal,
  Trophy,
  User,
  X,
} from 'lucide-react';
import {
  ActiveMockExamState,
  AiTutorSeed,
  AssessmentAttempt,
  NavSection,
  Question,
  TopicId,
  UserProfile,
} from './types';
import { TOPICS } from './data/topics';
import {
  clearAllStoredProgress,
  DEFAULT_PROFILE,
  loadActiveMockExam,
  loadAttempts,
  loadLearnedTopics,
  loadPlaygroundRuns,
  loadProfile,
  saveActiveMockExam,
  saveAttempts,
  saveLearnedTopics,
  savePlaygroundRuns,
  saveProfile,
} from './utils/storage';
import { ArcticAmbientDecor } from './components/ArcticAmbientDecor';
import { DashboardView } from './components/DashboardView';
import { LearnView } from './components/LearnView';
import { PracticeLaunchPreset, PracticeView } from './components/PracticeView';
import { MockTestsView } from './components/MockTestsView';
import { PlaygroundView } from './components/PlaygroundView';
import { AiTutorView } from './components/AiTutorView';
import { QuestionBankView } from './components/QuestionBankView';
import { LeaderboardView } from './components/LeaderboardView';
import { ProfileView } from './components/ProfileView';
import { ResultsView } from './components/ResultsView';
import { AuthModal } from './components/AuthModal';

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'learn', label: 'Learn', icon: BookOpen },
  { id: 'practice', label: 'Practice', icon: Code2 },
  { id: 'mock_tests', label: 'Mock Tests', icon: GraduationCap },
  { id: 'playground', label: 'Playground', icon: Terminal },
  { id: 'ai_tutor', label: 'AI Tutor', icon: Sparkles },
  { id: 'question_bank', label: 'Question Bank', icon: Database },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function App() {
  const [section, setSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Auth token kept strictly in React memory (never persisted in browser storage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [attempts, setAttempts] = useState<AssessmentAttempt[]>(() => loadAttempts());
  const [learnedTopics, setLearnedTopics] = useState<TopicId[]>(() => loadLearnedTopics());
  const [activeMockExam, setActiveMockExam] = useState<ActiveMockExamState | null>(() =>
    loadActiveMockExam()
  );
  const [playgroundRuns, setPlaygroundRuns] = useState<number>(() => loadPlaygroundRuns());

  const [selectedLearnTopic, setSelectedLearnTopic] = useState<TopicId>(TOPICS[0].id);
  const [practicePreset, setPracticePreset] = useState<PracticeLaunchPreset | null>(null);
  const [reviewingAttempt, setReviewingAttempt] = useState<AssessmentAttempt | null>(null);
  const [aiTutorSeed, setAiTutorSeed] = useState<AiTutorSeed | null>(null);

  // Sync Tailwind dark class with profile themePreference
  useEffect(() => {
    document.documentElement.classList.toggle('dark', profile.themePreference === 'dark');
  }, [profile.themePreference]);

  // Close profile dropdown on outside click or Escape
  useEffect(() => {
    if (!profileDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setProfileDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileDropdownOpen]);

  const handleNavigate = (target: NavSection) => {
    setReviewingAttempt(null);
    setSection(target);
    setMobileMenuOpen(false);
    setProfileDropdownOpen(false);
  };

  const handleOpenAuth = (mode: 'login' | 'register') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
    setProfileDropdownOpen(false);
  };

  const handleAuthenticated = (payload: {
    token: string;
    profile: UserProfile;
    progress: {
      attempts: AssessmentAttempt[];
      learnedTopics: TopicId[];
      activeMockExam: ActiveMockExamState | null;
      playgroundRuns: number;
    };
  }) => {
    setAuthToken(payload.token);
    setProfile(payload.profile);
    setAttempts(payload.progress.attempts);
    setLearnedTopics(payload.progress.learnedTopics);
    setActiveMockExam(payload.progress.activeMockExam);
    setPlaygroundRuns(payload.progress.playgroundRuns);
    setReviewingAttempt(null);
  };

  const handleLogout = async () => {
    setProfileDropdownOpen(false);
    if (authToken) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
    setAuthToken(null);
    setProfile(loadProfile());
    setAttempts(loadAttempts());
    setLearnedTopics(loadLearnedTopics());
    setActiveMockExam(loadActiveMockExam());
    setPlaygroundRuns(loadPlaygroundRuns());
    setReviewingAttempt(null);
  };

  const handleUpdateProfile = async (next: UserProfile) => {
    if (authToken) {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(next),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save profile changes.');
      }
      setProfile(data.profile);
    } else {
      setProfile(next);
      saveProfile(next);
    }
  };

  const handleToggleTheme = () => {
    const nextTheme = profile.themePreference === 'dark' ? 'light' : 'dark';
    handleUpdateProfile({ ...profile, themePreference: nextTheme }).catch(() => {
      setProfile((prev) => ({ ...prev, themePreference: nextTheme }));
    });
  };

  const handleRecordAttempt = (attempt: AssessmentAttempt) => {
    const updated = [attempt, ...attempts];
    setAttempts(updated);
    setReviewingAttempt(attempt);

    if (authToken) {
      fetch('/api/attempts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ attempt }),
      }).catch(() => {});
    } else {
      saveAttempts(updated);
    }
  };

  const handleUpdateActiveMockExam = (state: ActiveMockExamState | null) => {
    setActiveMockExam(state);
    if (authToken) {
      fetch('/api/progress', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ activeMockExam: state }),
      }).catch(() => {});
    } else {
      saveActiveMockExam(state);
    }
  };

  const handleToggleLearnedTopic = (topicId: TopicId) => {
    const exists = learnedTopics.includes(topicId);
    const next = exists
      ? learnedTopics.filter((id) => id !== topicId)
      : [...learnedTopics, topicId];
    setLearnedTopics(next);
    if (authToken) {
      fetch('/api/progress', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ learnedTopics: next }),
      }).catch(() => {});
    } else {
      saveLearnedTopics(next);
    }
  };

  const handleRecordedPlaygroundRun = () => {
    setPlaygroundRuns((prev) => {
      const next = prev + 1;
      if (!authToken) {
        savePlaygroundRuns(next);
      }
      return next;
    });
  };

  const handleStartTopicPractice = (topicId: TopicId) => {
    setReviewingAttempt(null);
    setPracticePreset({ topicId, nonce: Date.now() });
    setSection('practice');
    setMobileMenuOpen(false);
  };

  const handleLaunchFilteredPractice = (questions: Question[], title: string) => {
    setReviewingAttempt(null);
    setPracticePreset({ questions, title, nonce: Date.now() });
    setSection('practice');
    setMobileMenuOpen(false);
  };

  const handleStartTopicLearn = (topicId: TopicId) => {
    setReviewingAttempt(null);
    setSelectedLearnTopic(topicId);
    setSection('learn');
    setMobileMenuOpen(false);
  };

  const handleOpenAiTutor = (seed: AiTutorSeed) => {
    setReviewingAttempt(null);
    setAiTutorSeed(seed);
    setSection('ai_tutor');
    setMobileMenuOpen(false);
  };

  const handleResetProgress = () => {
    clearAllStoredProgress();
    if (!authToken) {
      setProfile(DEFAULT_PROFILE);
      setAttempts([]);
      setLearnedTopics([]);
      setActiveMockExam(null);
      setPlaygroundRuns(0);
    } else {
      setLearnedTopics([]);
      setActiveMockExam(null);
      fetch('/api/progress', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ learnedTopics: [], activeMockExam: null }),
      }).catch(() => {});
    }
    setReviewingAttempt(null);
  };

  const activeNavLabel = reviewingAttempt
    ? 'Assessment Results'
    : NAV_ITEMS.find((n) => n.id === section)?.label ?? 'Dashboard';

  const initials = profile.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderBrandMark = () => (
    <button
      type="button"
      onClick={() => handleNavigate('dashboard')}
      className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287C70] rounded-lg"
    >
      <div
        className="w-8 h-8 rounded-xl flex items-center justify-center shadow-sm border border-white/60 dark:border-white/10 shrink-0"
        style={{
          background: 'linear-gradient(135deg, #75C9AE 0%, #287C70 100%)',
        }}
      >
        <span className="font-mono text-[11px] font-bold text-white tracking-tighter">
          C++
        </span>
      </div>
      <div className="leading-tight">
        <div className="font-display text-sm font-bold tracking-tight text-[var(--text-primary)]">
          C++ Mastery
        </div>
        <div className="text-[10px] font-medium tracking-wider uppercase text-[#287C70] dark:text-[#75C9AE]">
          Arctic Mint
        </div>
      </div>
    </button>
  );

  const renderSidebarFooter = () => (
    <div className="p-3.5 border-t border-[var(--border-subtle)] space-y-2.5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleToggleTheme}
          aria-label={profile.themePreference === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--text-secondary)] transition-colors"
        >
          {profile.themePreference === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-[#E8A78C]" />
              <span>Arctic Mint</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-[#287C70]" />
              <span>Dark Mode</span>
            </>
          )}
        </button>

        {!authToken && (
          <button
            type="button"
            onClick={() => handleOpenAuth('login')}
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#287C70] hover:bg-[#1F645A] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 shadow-sm"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => handleNavigate('profile')}
        className="w-full text-left flex items-center gap-3 rounded-xl p-2 hover:bg-[var(--bg-mint-soft)]/70 transition-colors"
      >
        {profile.avatarDataUrl ? (
          <img
            src={profile.avatarDataUrl}
            alt={profile.name}
            className="w-8 h-8 rounded-xl object-cover border border-[var(--border-subtle)] shrink-0"
          />
        ) : (
          <div className="w-8 h-8 rounded-xl bg-[var(--bg-mint-soft)] border border-[#75C9AE]/50 flex items-center justify-center text-xs font-semibold text-[#287C70] dark:text-[#75C9AE] shrink-0">
            {initials || 'ST'}
          </div>
        )}
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
            {profile.name}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] truncate">
            {authToken ? `@${profile.username}` : 'Guest Session'}
          </div>
        </div>
      </button>
    </div>
  );

  return (
    <div className="relative min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex transition-colors">
      <ArcticAmbientDecor />

      {/* Desktop Glass Sidebar */}
      <aside className="hidden lg:flex lg:w-[248px] lg:flex-col lg:fixed lg:inset-y-0 z-20 border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] backdrop-blur-md">
        <div className="h-16 px-5 flex items-center border-b border-[var(--border-subtle)]">
          {renderBrandMark()}
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = !reviewingAttempt && section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287C70] ${
                  isActive
                    ? 'bg-[var(--bg-mint-soft)] text-[#287C70] dark:text-[#75C9AE] border border-[#75C9AE]/40 shadow-xs font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#287C70] dark:text-[#75C9AE]' : ''}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {renderSidebarFooter()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#243B36]/40 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-68 max-w-[82vw] bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] flex flex-col h-full shadow-2xl">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[var(--border-subtle)]">
              {renderBrandMark()}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = !reviewingAttempt && section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--bg-mint-soft)] text-[#287C70] dark:text-[#75C9AE] border border-[#75C9AE]/40 font-semibold'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            {renderSidebarFooter()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="relative z-10 flex-1 lg:pl-[248px] flex flex-col min-w-0">
        {/* Top Bar (Clean Header with Breadcrumb + Primary Action + Student Profile Dropdown) */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-8 border-b border-[var(--border-subtle)] bg-[var(--bg-header)] backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="hidden sm:inline text-xs text-[var(--text-muted)]">
                Workspace /
              </span>
              <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                {activeNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (activeMockExam) {
                  handleNavigate('mock_tests');
                } else {
                  handleNavigate('practice');
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#287C70] hover:bg-[#1F645A] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287C70]"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{activeMockExam ? 'Resume Mock Exam' : 'Start Practice'}</span>
            </button>

            {/* Student Profile Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setProfileDropdownOpen((o) => !o)}
                aria-expanded={profileDropdownOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] transition-colors shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287C70]"
              >
                {profile.avatarDataUrl ? (
                  <img
                    src={profile.avatarDataUrl}
                    alt={profile.name}
                    className="w-7 h-7 rounded-lg object-cover border border-[var(--border-subtle)] shrink-0"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-lg bg-[var(--bg-mint-soft)] flex items-center justify-center text-[11px] font-semibold text-[#287C70] dark:text-[#75C9AE] shrink-0">
                    {initials || 'ST'}
                  </div>
                )}
                <span className="hidden sm:inline text-xs font-medium text-[var(--text-primary)] max-w-[120px] truncate">
                  {profile.name}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[var(--text-muted)] transition-transform ${
                    profileDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {profileDropdownOpen && (
                <div
                  role="menu"
                  aria-label="Student profile menu"
                  className="absolute right-0 mt-2 w-60 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-hover)] py-2 z-40"
                >
                  <div className="px-4 py-2.5 border-b border-[var(--border-subtle)]">
                    <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {profile.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      {authToken ? `@${profile.username}` : 'Guest Session'} · {profile.semester}
                    </div>
                  </div>

                  <div className="py-1.5 px-1.5 space-y-0.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNavigate('profile')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-mint-soft)]/60 hover:text-[#287C70] dark:hover:text-[#75C9AE] transition-colors text-left"
                    >
                      <User className="w-3.5 h-3.5 shrink-0" />
                      <span>Student Profile & XP</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNavigate('profile')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-mint-soft)]/60 hover:text-[#287C70] dark:hover:text-[#75C9AE] transition-colors text-left"
                    >
                      <Settings className="w-3.5 h-3.5 shrink-0" />
                      <span>Account Settings</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNavigate('playground')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-mint-soft)]/60 hover:text-[#287C70] dark:hover:text-[#75C9AE] transition-colors text-left"
                    >
                      <Terminal className="w-3.5 h-3.5 shrink-0" />
                      <span>C++ Playground</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        handleToggleTheme();
                        setProfileDropdownOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-mint-soft)]/60 hover:text-[#287C70] dark:hover:text-[#75C9AE] transition-colors text-left"
                    >
                      {profile.themePreference === 'dark' ? (
                        <Sun className="w-3.5 h-3.5 shrink-0 text-[#E8A78C]" />
                      ) : (
                        <Moon className="w-3.5 h-3.5 shrink-0 text-[#287C70]" />
                      )}
                      <span>
                        {profile.themePreference === 'dark'
                          ? 'Switch to Arctic Mint'
                          : 'Switch to Dark Mode'}
                      </span>
                    </button>
                  </div>

                  <div className="pt-1.5 mt-1 border-t border-[var(--border-subtle)] px-1.5">
                    {authToken ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors text-left"
                      >
                        <LogOut className="w-3.5 h-3.5 shrink-0" />
                        <span>Sign Out</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleOpenAuth('login')}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#287C70] dark:text-[#75C9AE] hover:bg-[var(--bg-mint-soft)]/70 transition-colors text-left"
                      >
                        <LogIn className="w-3.5 h-3.5 shrink-0" />
                        <span>Sign In / Create Account</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-7 max-w-[1220px] w-full mx-auto">
          {reviewingAttempt ? (
            <ResultsView
              attempt={reviewingAttempt}
              profile={profile}
              onBack={() => setReviewingAttempt(null)}
              onPracticeTopic={handleStartTopicPractice}
              onLearnTopic={handleStartTopicLearn}
              onOpenAiTutor={handleOpenAiTutor}
            />
          ) : (
            <>
              {section === 'dashboard' && (
                <DashboardView
                  profile={profile}
                  attempts={attempts}
                  learnedTopics={learnedTopics}
                  activeMockExam={activeMockExam}
                  onNavigate={handleNavigate}
                  onStartTopicPractice={handleStartTopicPractice}
                  onStartTopicLearn={handleStartTopicLearn}
                  onReviewAttempt={(att) => setReviewingAttempt(att)}
                />
              )}

              {section === 'learn' && (
                <LearnView
                  selectedTopicId={selectedLearnTopic}
                  onSelectTopic={setSelectedLearnTopic}
                  learnedTopics={learnedTopics}
                  onToggleLearned={handleToggleLearnedTopic}
                  onStartTopicPractice={handleStartTopicPractice}
                  onOpenAiTutor={handleOpenAiTutor}
                  profile={profile}
                />
              )}

              {section === 'practice' && (
                <PracticeView
                  profile={profile}
                  preset={practicePreset}
                  onCompleteAttempt={handleRecordAttempt}
                  onOpenAiTutor={handleOpenAiTutor}
                />
              )}

              {section === 'mock_tests' && (
                <MockTestsView
                  profile={profile}
                  activeExam={activeMockExam}
                  onUpdateActiveExam={handleUpdateActiveMockExam}
                  onCompleteExam={handleRecordAttempt}
                />
              )}

              {section === 'playground' && (
                <PlaygroundView
                  profile={profile}
                  authToken={authToken}
                  onOpenAiTutor={handleOpenAiTutor}
                  onRecordedRun={handleRecordedPlaygroundRun}
                />
              )}

              {section === 'ai_tutor' && (
                <AiTutorView
                  profile={profile}
                  attempts={attempts}
                  seed={aiTutorSeed}
                />
              )}

              {section === 'question_bank' && (
                <QuestionBankView
                  profile={profile}
                  onLaunchFilteredPractice={handleLaunchFilteredPractice}
                />
              )}

              {section === 'leaderboard' && (
                <LeaderboardView
                  profile={profile}
                  attempts={attempts}
                  learnedTopics={learnedTopics}
                />
              )}

              {section === 'profile' && (
                <ProfileView
                  profile={profile}
                  authToken={authToken}
                  attempts={attempts}
                  learnedTopics={learnedTopics}
                  playgroundRuns={playgroundRuns}
                  onSaveProfile={handleUpdateProfile}
                  onOpenAuth={handleOpenAuth}
                  onLogout={handleLogout}
                  onReviewAttempt={(att) => setReviewingAttempt(att)}
                  onResetProgress={handleResetProgress}
                />
              )}
            </>
          )}
        </main>
      </div>

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}
