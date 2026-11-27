import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  Bell,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Edit3,
  Eye,
  GraduationCap,
  IdCard,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Moon,
  Shield,
  Sun,
  Trash2,
  Upload,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  AssessmentAttempt,
  DifficultyLevel,
  ThemeMode,
  TopicId,
  UserProfile,
  WhitespaceMode,
} from '../types';
import { TOPICS } from '../data/topics';
import {
  ACHIEVEMENTS,
  computeDashboardMetrics,
  computeGamification,
  formatDuration,
} from '../utils/evaluation';

interface ProfileViewProps {
  profile: UserProfile;
  authToken: string | null;
  attempts: AssessmentAttempt[];
  learnedTopics: TopicId[];
  playgroundRuns: number;
  onSaveProfile: (next: UserProfile) => Promise<void> | void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onLogout: () => void;
  onReviewAttempt: (attempt: AssessmentAttempt) => void;
  onResetProgress: () => void;
}

const MAX_AVATAR_BYTES = Math.floor(1.5 * 1024 * 1024);
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  return parts
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  authToken,
  attempts,
  learnedTopics,
  playgroundRuns,
  onSaveProfile,
  onOpenAuth,
  onLogout,
  onReviewAttempt,
  onResetProgress,
}) => {
  const metrics = computeDashboardMetrics(attempts);
  const gamification = computeGamification(
    attempts,
    learnedTopics.length,
    profile.dailyGoalTarget || 3
  );

  // Edit Profile Modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editDraft, setEditDraft] = useState<UserProfile>(profile);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Account Preferences state
  const [prefsDraft, setPrefsDraft] = useState<UserProfile>(profile);
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsNotice, setPrefsNotice] = useState<string | null>(null);
  const [prefsError, setPrefsError] = useState<string | null>(null);

  // Change Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Change Email with verification state
  const [newEmailInput, setNewEmailInput] = useState('');
  const [emailPasswordInput, setEmailPasswordInput] = useState('');
  const [emailVerifyCode, setEmailVerifyCode] = useState('');
  const [codePreview, setCodePreview] = useState<string | null>(null);
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailMsg, setEmailMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Reset confirmation modal
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Keep prefsDraft synced if profile prop changes externally (e.g. login/logout)
  React.useEffect(() => {
    setPrefsDraft(profile);
  }, [profile]);

  const isEditDirty = useMemo(() => {
    return (
      editDraft.name !== profile.name ||
      editDraft.username !== profile.username ||
      editDraft.avatarDataUrl !== profile.avatarDataUrl ||
      editDraft.university !== profile.university ||
      editDraft.degreeProgram !== profile.degreeProgram ||
      editDraft.semester !== profile.semester ||
      editDraft.studentId !== profile.studentId ||
      editDraft.bio !== profile.bio ||
      editDraft.learningGoals !== profile.learningGoals ||
      editDraft.track !== profile.track
    );
  }, [editDraft, profile]);

  const openEditModal = () => {
    setEditDraft(profile);
    setEditError(null);
    setConfirmDiscardOpen(false);
    setEditModalOpen(true);
  };

  const requestCloseEditModal = () => {
    if (editSaving) return;
    if (isEditDirty) {
      setConfirmDiscardOpen(true);
    } else {
      setEditModalOpen(false);
    }
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setEditError('Please choose a PNG, JPEG, or WebP image file.');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setEditError('Profile picture must be 1.5 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditDraft((prev) => ({ ...prev, avatarDataUrl: reader.result as string }));
      }
    };
    reader.onerror = () => {
      setEditError('Could not read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEditProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError(null);

    const cleanName = editDraft.name.trim();
    const cleanUsername = editDraft.username.trim().toLowerCase();

    if (cleanName.length < 2 || cleanName.length > 80) {
      setEditError('Full name must be between 2 and 80 characters.');
      return;
    }
    if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
      setEditError('Username must be 3–24 characters using letters, numbers, or underscores.');
      return;
    }

    const payload: UserProfile = {
      ...profile,
      ...editDraft,
      name: cleanName,
      username: cleanUsername,
      university: editDraft.university.trim() || 'Department of Computer Science',
      degreeProgram: editDraft.degreeProgram.trim() || 'B.S. Computer Science',
      semester: editDraft.semester.trim() || 'Semester 1',
      studentId: editDraft.studentId.trim(),
      bio: editDraft.bio.trim(),
      learningGoals: editDraft.learningGoals.trim(),
      track: editDraft.track.trim() || 'Programming Fundamentals (CS-101)',
    };

    setEditSaving(true);
    try {
      await onSaveProfile(payload);
      setEditModalOpen(false);
      setConfirmDiscardOpen(false);
      setProfileNotice('Your profile changes have been saved.');
      window.setTimeout(() => setProfileNotice(null), 3500);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Unable to save profile changes.');
    } finally {
      setEditSaving(false);
    }
  };

  const handleSaveAccountPreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setPrefsError(null);
    setPrefsNotice(null);
    setPrefsSaving(true);
    try {
      const next: UserProfile = {
        ...profile,
        themePreference: prefsDraft.themePreference,
        defaultWhitespaceMode: prefsDraft.defaultWhitespaceMode,
        preferredDifficulty: prefsDraft.preferredDifficulty,
        editorFontSize: prefsDraft.editorFontSize,
        dailyGoalTarget: Math.max(1, Math.min(10, Number(prefsDraft.dailyGoalTarget) || 3)),
        notifyDailyGoal: prefsDraft.notifyDailyGoal,
        notifyStreakReminder: prefsDraft.notifyStreakReminder,
        notifyWeeklyDigest: prefsDraft.notifyWeeklyDigest,
        profileVisibility: prefsDraft.profileVisibility,
        showOnLeaderboard: prefsDraft.showOnLeaderboard,
      };
      await onSaveProfile(next);
      setPrefsNotice('Account preferences saved.');
      window.setTimeout(() => setPrefsNotice(null), 3000);
    } catch (err) {
      setPrefsError(err instanceof Error ? err.message : 'Failed to update preferences.');
    } finally {
      setPrefsSaving(false);
    }
  };

  const handleThemeToggle = async (nextTheme: ThemeMode) => {
    setPrefsDraft((prev) => ({ ...prev, themePreference: nextTheme }));
    try {
      await onSaveProfile({ ...profile, themePreference: nextTheme });
    } catch {
      // handled in preferences if failed
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (!authToken) {
      setPwMsg({ type: 'err', text: 'Sign in to manage password security.' });
      return;
    }
    if (!currentPassword || !newPassword) {
      setPwMsg({ type: 'err', text: 'Enter your current password and a new password.' });
      return;
    }
    if (newPassword.length < 8) {
      setPwMsg({ type: 'err', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwMsg({ type: 'err', text: 'New password confirmation does not match.' });
      return;
    }

    setPwBusy(true);
    try {
      const res = await fetch('/api/account/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwMsg({ type: 'err', text: data.error || 'Could not update password.' });
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPwMsg({ type: 'ok', text: 'Password updated securely.' });
    } catch {
      setPwMsg({ type: 'err', text: 'Network error while updating password.' });
    } finally {
      setPwBusy(false);
    }
  };

  const handleRequestEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailMsg(null);
    if (!authToken) return;
    if (!newEmailInput.trim() || !emailPasswordInput) {
      setEmailMsg({ type: 'err', text: 'Enter your new email address and current password.' });
      return;
    }
    setEmailBusy(true);
    try {
      const res = await fetch('/api/account/request-email-change', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          newEmail: newEmailInput.trim(),
          currentPassword: emailPasswordInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEmailMsg({ type: 'err', text: data.error || 'Unable to request email change.' });
        return;
      }
      setCodePreview(data.verificationCodePreview ?? null);
      setEmailPasswordInput('');
      setNewEmailInput('');
      await onSaveProfile({ ...profile, pendingEmail: data.pendingEmail });
      setEmailMsg({
        type: 'ok',
        text: `Verification code sent for ${data.pendingEmail}. Enter the 6-digit code below to confirm.`,
      });
    } catch {
      setEmailMsg({ type: 'err', text: 'Network error while requesting email verification.' });
    } finally {
      setEmailBusy(false);
    }
  };

  const handleVerifyEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailMsg(null);
    if (!authToken || !emailVerifyCode.trim()) return;
    setEmailBusy(true);
    try {
      const res = await fetch('/api/account/verify-email-change', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ code: emailVerifyCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEmailMsg({ type: 'err', text: data.error || 'Verification failed.' });
        return;
      }
      setEmailVerifyCode('');
      setCodePreview(null);
      await onSaveProfile(data.profile);
      setEmailMsg({ type: 'ok', text: `Email updated to ${data.profile.email}.` });
    } catch {
      setEmailMsg({ type: 'err', text: 'Network error while verifying email code.' });
    } finally {
      setEmailBusy(false);
    }
  };

  const formattedCreatedAt = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '—';

  const unlockedCount = ACHIEVEMENTS.filter((a) =>
    a.checkUnlocked(attempts, learnedTopics.length)
  ).length;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            Student Profile & Account Settings
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Manage your academic identity, profile details, security credentials, preferences, and quiz records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openEditModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#287C70] hover:bg-[#1F645A] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 shadow-sm"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Profile</span>
          </button>

          {authToken ? (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-secondary)] transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#287C70]/35 bg-[var(--bg-mint-soft)] hover:bg-[#75C9AE]/25 text-xs font-medium text-[#287C70] dark:text-[#75C9AE] transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In / Register</span>
            </button>
          )}
        </div>
      </div>

      {/* Status Notices */}
      {profileNotice && (
        <div className="p-3.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{profileNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setProfileNotice(null)}
            className="text-emerald-600 dark:text-emerald-400 hover:opacity-80"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {!authToken && (
        <div className="rounded-2xl border border-[#287C70]/25 bg-[var(--bg-mint-soft)] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              Guest Study Mode Active
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Sign in or create a student account to save your profile, avatar, quiz history, and XP across sessions in the platform database.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-primary)] transition-colors"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="px-3.5 py-2 rounded-xl bg-[#287C70] hover:bg-[#1F645A] text-white text-xs font-medium transition-colors"
            >
              Create Account
            </button>
          </div>
        </div>
      )}

      {/* Profile Overview Card + Gamification */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Identity Summary Card */}
        <div className="lg:col-span-7 arctic-card rounded-2xl border border-[var(--border-subtle)] p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
            <div className="flex items-start gap-4">
              {profile.avatarDataUrl ? (
                <img
                  src={profile.avatarDataUrl}
                  alt={profile.name}
                  className="w-20 h-20 rounded-2xl object-cover border border-[var(--border-subtle)] shrink-0"
                />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-[var(--bg-mint-soft)] border border-[#287C70]/35 flex items-center justify-center text-xl font-semibold text-[#287C70] dark:text-[#75C9AE] shrink-0">
                  {getInitials(profile.name)}
                </div>
              )}

              <div className="space-y-1 min-w-0">
                <h2 className="text-xl font-semibold text-[var(--text-primary)] truncate">
                  {profile.name}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                  <span className="font-mono text-[#287C70] dark:text-[#75C9AE]">
                    @{profile.username}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Level {gamification.level} ({gamification.levelTitle})</span>
                </div>
                <div className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5 pt-0.5">
                  <Mail className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  <span className="truncate">{profile.email}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={openEditModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[#287C70]/50 text-xs font-medium text-[var(--text-primary)] transition-colors self-start shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
          </div>

          {/* Academic Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)]">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-1">
              <div className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-[#287C70] dark:text-[#75C9AE]" />
                <span>University / Institution</span>
              </div>
              <div className="text-xs font-medium text-[var(--text-primary)]">
                {profile.university}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-1">
              <div className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
                <UserIcon className="w-3.5 h-3.5 text-[#287C70] dark:text-[#75C9AE]" />
                <span>Degree Program & Semester</span>
              </div>
              <div className="text-xs font-medium text-[var(--text-primary)]">
                {profile.degreeProgram} · {profile.semester}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-1">
              <div className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
                <IdCard className="w-3.5 h-3.5 text-[#75C9AE]" />
                <span>Student ID</span>
              </div>
              <div className="text-xs font-mono text-[var(--text-primary)]">
                {profile.studentId || 'Not provided'}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-1">
              <div className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#E8A78C]" />
                <span>Account Created</span>
              </div>
              <div className="text-xs font-medium text-[var(--text-primary)]">
                {formattedCreatedAt}
              </div>
            </div>
          </div>

          {/* Bio & Learning Goals */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-subtle)]">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">Short Bio</div>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                {profile.bio || 'No bio added yet. Click Edit Profile to introduce yourself.'}
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">Learning Goals</div>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                {profile.learningGoals || 'No custom learning goals set yet.'}
              </p>
            </div>
          </div>
        </div>

        {/* Personal Progress & Gamification Level */}
        <div className="lg:col-span-5 space-y-6">
          <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Academic Progress & XP
              </h2>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#287C70] dark:text-[#75C9AE]">
                {gamification.totalXp} XP
              </span>
            </div>

            {/* Level Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  Level {gamification.level} · {gamification.levelTitle}
                </span>
                <span className="font-mono tabular-nums text-[var(--text-muted)]">
                  {gamification.xpIntoLevel}/{gamification.xpForNextLevel} XP
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                <div
                  className="h-full bg-[#287C70] transition-all"
                  style={{ width: `${gamification.levelProgressPct}%` }}
                />
              </div>
            </div>

            {/* Daily Goal */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  Daily Quiz Goal
                </span>
                <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                  {gamification.todayQuizzes} / {gamification.dailyGoalTarget} today
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${gamification.dailyProgressPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <div className="text-xs text-[var(--text-muted)]">Quizzes Done</div>
                <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-[var(--text-primary)]">
                  {metrics.totalQuizzes}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <div className="text-xs text-[var(--text-muted)]">Avg Score</div>
                <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-[var(--text-primary)]">
                  {metrics.totalQuizzes > 0 ? `${metrics.averageScore}%` : '—'}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <div className="text-xs text-[var(--text-muted)]">Modules Studied</div>
                <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-[var(--text-primary)]">
                  {learnedTopics.length}/{TOPICS.length}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <div className="text-xs text-[var(--text-muted)]">Sandbox Runs</div>
                <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-[var(--text-primary)]">
                  {playgroundRuns}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Achievements Panel */}
      <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Achievement Badges & Milestones
          </h2>
          <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
            {unlockedCount} / {ACHIEVEMENTS.length} Unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = ach.checkUnlocked(attempts, learnedTopics.length);
            return (
              <div
                key={ach.id}
                className={`rounded-xl border p-3.5 flex items-start gap-3 ${
                  unlocked
                    ? 'border-[#287C70]/35 bg-[var(--bg-mint-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] opacity-75'
                }`}
              >
                {unlocked ? (
                  <Award className="w-5 h-5 text-[#287C70] dark:text-[#75C9AE] shrink-0 mt-0.5" />
                ) : (
                  <Lock className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {ach.title}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-[#287C70] dark:text-[#75C9AE]">
                      +{ach.pointsReward} XP
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                    {ach.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Account Settings Split: Preferences + Security & Privacy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Learning, Appearance, Notifications & Privacy Preferences */}
        <form
          onSubmit={handleSaveAccountPreferences}
          className="lg:col-span-6 arctic-card rounded-2xl border border-[var(--border-subtle)] p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Account Preferences & Privacy
            </h2>
            <span className="text-xs text-[var(--text-muted)]">Auto-applied</span>
          </div>

          {prefsError && (
            <div className="p-3 rounded-lg border border-rose-500/50 bg-rose-500/10 text-xs text-rose-500 dark:text-rose-300">
              {prefsError}
            </div>
          )}
          {prefsNotice && (
            <div className="p-3 rounded-lg border border-emerald-500/50 bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300">
              {prefsNotice}
            </div>
          )}

          {/* Theme Preference */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Theme Appearance
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleThemeToggle('light')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-medium transition-colors ${
                  profile.themePreference === 'light'
                    ? 'border-[#287C70] bg-[var(--bg-mint-soft)] text-[#287C70] dark:text-[#75C9AE]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-[#E8A78C]" />
                <span>Arctic Mint</span>
              </button>
              <button
                type="button"
                onClick={() => handleThemeToggle('dark')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-medium transition-colors ${
                  profile.themePreference === 'dark'
                    ? 'border-[#287C70] bg-[var(--bg-mint-soft)] text-[#287C70] dark:text-[#75C9AE]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Dark Mode</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Output Whitespace Rule
              </label>
              <select
                value={prefsDraft.defaultWhitespaceMode}
                onChange={(e) =>
                  setPrefsDraft({
                    ...prefsDraft,
                    defaultWhitespaceMode: e.target.value as WhitespaceMode,
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
              >
                <option value="trim">Trim Trailing Spaces</option>
                <option value="exact">Exact Whitespace</option>
                <option value="ignore_whitespace">Ignore All Whitespace</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Preferred Difficulty
              </label>
              <select
                value={prefsDraft.preferredDifficulty}
                onChange={(e) =>
                  setPrefsDraft({
                    ...prefsDraft,
                    preferredDifficulty: e.target.value as DifficultyLevel | 'All',
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
              >
                <option value="All">All Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Code Editor Font Size
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['sm', 'md', 'lg'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setPrefsDraft({ ...prefsDraft, editorFontSize: sz })}
                    className={`py-2 rounded-xl border text-xs font-medium transition-colors ${
                      prefsDraft.editorFontSize === sz
                        ? 'border-[#287C70] bg-[var(--bg-mint-soft)] text-[#287C70] dark:text-[#75C9AE]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                    }`}
                  >
                    {sz === 'sm' ? 'Compact' : sz === 'md' ? 'Standard' : 'Large'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Daily Quiz Goal (1–10)
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={prefsDraft.dailyGoalTarget}
                onChange={(e) =>
                  setPrefsDraft({
                    ...prefsDraft,
                    dailyGoalTarget: Math.max(1, Math.min(10, Number(e.target.value) || 3)),
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs font-mono tabular-nums text-[var(--text-primary)]"
              />
            </div>
          </div>

          {/* Notification Preferences */}
          <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
            <div className="text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-[#287C70] dark:text-[#75C9AE]" />
              <span>Notification Preferences</span>
            </div>
            <label className="flex items-center justify-between gap-3 py-1.5 text-xs text-[var(--text-secondary)] cursor-pointer">
              <span>Daily learning goal reminders</span>
              <input
                type="checkbox"
                checked={prefsDraft.notifyDailyGoal}
                onChange={(e) =>
                  setPrefsDraft({ ...prefsDraft, notifyDailyGoal: e.target.checked })
                }
                className="rounded accent-[#287C70] w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between gap-3 py-1.5 text-xs text-[var(--text-secondary)] cursor-pointer">
              <span>Streak continuity alerts</span>
              <input
                type="checkbox"
                checked={prefsDraft.notifyStreakReminder}
                onChange={(e) =>
                  setPrefsDraft({ ...prefsDraft, notifyStreakReminder: e.target.checked })
                }
                className="rounded accent-[#287C70] w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between gap-3 py-1.5 text-xs text-[var(--text-secondary)] cursor-pointer">
              <span>Weekly performance digest</span>
              <input
                type="checkbox"
                checked={prefsDraft.notifyWeeklyDigest}
                onChange={(e) =>
                  setPrefsDraft({ ...prefsDraft, notifyWeeklyDigest: e.target.checked })
                }
                className="rounded accent-[#287C70] w-4 h-4"
              />
            </label>
          </div>

          {/* Account Privacy */}
          <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
            <div className="text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-[#287C70] dark:text-[#75C9AE]" />
              <span>Account Privacy</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-[11px] text-[var(--text-muted)]">
                  Profile Visibility
                </label>
                <select
                  value={prefsDraft.profileVisibility}
                  onChange={(e) =>
                    setPrefsDraft({
                      ...prefsDraft,
                      profileVisibility: e.target.value as 'cohort' | 'private',
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
                >
                  <option value="cohort">Visible to CS-101 Cohort</option>
                  <option value="private">Private (Only Me)</option>
                </select>
              </div>
              <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)] cursor-pointer self-end">
                <span>Show on Leaderboard</span>
                <input
                  type="checkbox"
                  checked={prefsDraft.showOnLeaderboard}
                  onChange={(e) =>
                    setPrefsDraft({ ...prefsDraft, showOnLeaderboard: e.target.checked })
                  }
                  className="rounded accent-[#287C70] w-4 h-4"
                />
              </label>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between gap-3">
            <button
              type="submit"
              disabled={prefsSaving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#287C70] hover:bg-[#1F645A] disabled:opacity-50 text-white text-xs font-medium transition-colors"
            >
              {prefsSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              <span>{prefsSaving ? 'Saving...' : 'Save Preferences'}</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs text-rose-500 hover:text-rose-400"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset Local Progress</span>
            </button>
          </div>
        </form>

        {/* Security Settings: Password & Email Verification */}
        <div className="lg:col-span-6 space-y-6">
          {/* Change Password */}
          <form
            onSubmit={handlePasswordChange}
            className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#287C70] dark:text-[#75C9AE]" />
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Password Security
                </h2>
              </div>
              {!authToken && (
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="text-xs font-medium text-[#287C70] dark:text-[#75C9AE] hover:underline"
                >
                  Sign In Required
                </button>
              )}
            </div>

            {pwMsg && (
              <div
                className={`p-3 rounded-lg border text-xs ${
                  pwMsg.type === 'ok'
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-rose-500/50 bg-rose-500/10 text-rose-600 dark:text-rose-300'
                }`}
              >
                {pwMsg.text}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Current Password
              </label>
              <input
                type="password"
                disabled={!authToken}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] disabled:opacity-50"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  New Password (8+ chars)
                </label>
                <input
                  type="password"
                  disabled={!authToken}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] disabled:opacity-50"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  disabled={!authToken}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="w-full px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] disabled:opacity-50"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!authToken || pwBusy}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#287C70] hover:bg-[#1F645A] disabled:opacity-45 text-white text-xs font-medium transition-colors"
            >
              {pwBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{pwBusy ? 'Updating Password...' : 'Change Password'}</span>
            </button>
          </form>

          {/* Change Email with Verification */}
          <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#287C70] dark:text-[#75C9AE]" />
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Email Address & Verification
                </h2>
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)] truncate max-w-[180px]">
                {profile.email}
              </span>
            </div>

            {emailMsg && (
              <div
                className={`p-3 rounded-xl border text-xs ${
                  emailMsg.type === 'ok'
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-rose-500/50 bg-rose-500/10 text-rose-600 dark:text-rose-300'
                }`}
              >
                {emailMsg.text}
              </div>
            )}

            <form onSubmit={handleRequestEmailChange} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    New Email Address
                  </label>
                  <input
                    type="email"
                    disabled={!authToken}
                    value={newEmailInput}
                    onChange={(e) => setNewEmailInput(e.target.value)}
                    placeholder="new.address@university.edu"
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs text-[var(--text-primary)] disabled:opacity-50 focus:outline-none focus:border-[#287C70]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Confirm Current Password
                  </label>
                  <input
                    type="password"
                    disabled={!authToken}
                    value={emailPasswordInput}
                    onChange={(e) => setEmailPasswordInput(e.target.value)}
                    placeholder="Current password"
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs text-[var(--text-primary)] disabled:opacity-50 focus:outline-none focus:border-[#287C70]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={!authToken || emailBusy}
                className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[#287C70]/50 disabled:opacity-45 text-xs font-medium text-[var(--text-primary)] transition-colors"
              >
                Request Email Verification Code
              </button>
            </form>

            {(profile.pendingEmail || codePreview) && authToken && (
              <form
                onSubmit={handleVerifyEmailChange}
                className="pt-3 border-t border-[var(--border-subtle)] space-y-3"
              >
                <div className="text-xs text-[var(--text-secondary)]">
                  Pending verification for{' '}
                  <strong className="font-mono text-[#287C70] dark:text-[#75C9AE]">{profile.pendingEmail}</strong>
                  {codePreview && (
                    <span className="ml-2 text-[var(--text-muted)]">
                      (Verification code: <code className="font-mono font-semibold text-[var(--text-primary)]">{codePreview}</code>)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2.5">
                  <input
                    type="text"
                    value={emailVerifyCode}
                    onChange={(e) => setEmailVerifyCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="flex-1 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
                  />
                  <button
                    type="submit"
                    disabled={emailBusy}
                    className="px-4 py-2 rounded-xl bg-[#287C70] hover:bg-[#1F645A] text-white text-xs font-medium"
                  >
                    Verify & Update Email
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Full Quiz History */}
      <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Complete Quiz History
          </h2>
          <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
            {attempts.length} records
          </span>
        </div>

        {attempts.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--text-muted)]">
            No completed assessments recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-muted)]">
                  <th className="py-2.5 px-5 font-medium">Assessment</th>
                  <th className="py-2.5 px-3 font-medium">Mode</th>
                  <th className="py-2.5 px-3 font-medium">Date</th>
                  <th className="py-2.5 px-3 font-medium text-right">Marks</th>
                  <th className="py-2.5 px-3 font-medium text-right">Score</th>
                  <th className="py-2.5 px-3 font-medium text-right">Duration</th>
                  <th className="py-2.5 px-5 font-medium text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {attempts.map((a) => (
                  <tr key={a.id} className="hover:bg-[var(--bg-elevated)]/60 transition-colors">
                    <td className="py-3 px-5 text-xs font-medium text-[var(--text-primary)]">
                      {a.title}
                    </td>
                    <td className="py-3 px-3 text-xs text-[var(--text-muted)]">
                      {a.mode === 'mock_exam' ? 'Mock Exam' : 'Practice'}
                    </td>
                    <td className="py-3 px-3 text-xs text-[var(--text-muted)]">
                      {new Date(a.completedAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-[var(--text-secondary)]">
                      {a.marksObtained}/{a.totalMarks}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs font-semibold text-[#287C70] dark:text-[#75C9AE]">
                      {a.percentage}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-[var(--text-muted)]">
                      {formatDuration(a.durationSeconds)}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onReviewAttempt(a)}
                        className="text-xs font-medium text-[#287C70] dark:text-[#75C9AE] hover:underline"
                      >
                        Open Analytics
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      {editModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#243B36]/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Profile"
        >
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl">
            <div className="sticky top-0 z-10 px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Edit Student Profile
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Update your avatar, academic affiliation, bio, and learning goals.
                </p>
              </div>
              <button
                type="button"
                onClick={requestCloseEditModal}
                aria-label="Close edit profile modal"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditProfile} className="p-6 space-y-5">
              {editError && (
                <div className="p-3 rounded-xl border border-rose-500/50 bg-rose-500/10 text-xs text-rose-500 dark:text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              {/* Avatar Upload & Preview */}
              <div className="flex flex-wrap items-center gap-4 p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                {editDraft.avatarDataUrl ? (
                  <img
                    src={editDraft.avatarDataUrl}
                    alt="Profile preview"
                    className="w-16 h-16 rounded-2xl object-cover border border-[var(--border-subtle)] shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-[var(--bg-mint-soft)] border border-[#287C70]/35 flex items-center justify-center text-base font-semibold text-[#287C70] dark:text-[#75C9AE] shrink-0">
                    {getInitials(editDraft.name)}
                  </div>
                )}

                <div className="flex-1 min-w-[200px] space-y-1.5">
                  <div className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-[#287C70] dark:text-[#75C9AE]" />
                    <span>Profile Picture</span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    PNG, JPEG, or WebP up to 1.5 MB.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAvatarFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-canvas)] text-xs font-medium text-[var(--text-primary)] transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Photo</span>
                    </button>
                    {editDraft.avatarDataUrl && (
                      <button
                        type="button"
                        onClick={() => setEditDraft({ ...editDraft, avatarDataUrl: null })}
                        className="px-2.5 py-1.5 rounded-lg text-xs text-rose-500 hover:bg-rose-500/10 transition-colors"
                      >
                        Remove Photo
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={editDraft.name}
                    onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Username *
                  </label>
                  <input
                    type="text"
                    value={editDraft.username}
                    onChange={(e) => setEditDraft({ ...editDraft, username: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm font-mono text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    University / Institution
                  </label>
                  <input
                    type="text"
                    value={editDraft.university}
                    onChange={(e) => setEditDraft({ ...editDraft, university: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Student ID (optional)
                  </label>
                  <input
                    type="text"
                    value={editDraft.studentId}
                    onChange={(e) => setEditDraft({ ...editDraft, studentId: e.target.value })}
                    placeholder="e.g., CS-2026-041"
                    className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm font-mono text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Degree Program
                  </label>
                  <input
                    type="text"
                    value={editDraft.degreeProgram}
                    onChange={(e) => setEditDraft({ ...editDraft, degreeProgram: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Semester
                  </label>
                  <input
                    type="text"
                    value={editDraft.semester}
                    onChange={(e) => setEditDraft({ ...editDraft, semester: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Course Track
                  </label>
                  <input
                    type="text"
                    value={editDraft.track}
                    onChange={(e) => setEditDraft({ ...editDraft, track: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Short Bio
                </label>
                <textarea
                  rows={2}
                  value={editDraft.bio}
                  onChange={(e) => setEditDraft({ ...editDraft, bio: e.target.value })}
                  placeholder="Share your CS background or programming interests..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Learning Goals
                </label>
                <textarea
                  rows={2}
                  value={editDraft.learningGoals}
                  onChange={(e) => setEditDraft({ ...editDraft, learningGoals: e.target.value })}
                  placeholder="e.g., Master nested loops, functions, and pass-by-reference before midterms..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  disabled={editSaving}
                  onClick={requestCloseEditModal}
                  className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#287C70] hover:bg-[#1F645A] disabled:opacity-50 text-white text-xs font-medium transition-colors"
                >
                  {editSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editSaving ? 'Saving Changes...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Unsaved Changes Confirmation Modal */}
      {confirmDiscardOpen && (
        <div
          className="fixed inset-0 z-[60] bg-[#243B36]/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Discard Unsaved Profile Changes"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Discard Unsaved Changes?
            </h3>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              You have unsaved edits in your profile form. Leaving now will discard those modifications.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDiscardOpen(false)}
                className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDiscardOpen(false);
                  setEditModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium"
              >
                Discard Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Progress Confirmation Modal */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#243B36]/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Reset Progress"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Reset Local Study Progress?
            </h3>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              This clears locally stored quiz attempts, mock exam progress, and reviewed topic markers from your browser.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmResetOpen(false);
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
