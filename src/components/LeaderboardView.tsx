import React, { useEffect, useState } from 'react';
import { Award, Flame, Trophy } from 'lucide-react';
import { AssessmentAttempt, TopicId, UserProfile } from '../types';
import {
  ACHIEVEMENTS,
  computeDashboardMetrics,
  computeGamification,
} from '../utils/evaluation';

interface LeaderboardViewProps {
  profile: UserProfile;
  attempts: AssessmentAttempt[];
  learnedTopics?: TopicId[];
}

interface CohortRow {
  id: string;
  name: string;
  department: string;
  points: number;
  accuracy: number;
  streak: number;
  quizzes: number;
  avatarDataUrl?: string | null;
  isCurrentUser?: boolean;
}

const COHORT_PEERS: Omit<CohortRow, 'isCurrentUser'>[] = [
  { id: 'p1', name: 'Nadia Patel', department: 'CS-101 Section A', points: 1480, accuracy: 92, streak: 7, quizzes: 14 },
  { id: 'p2', name: 'Liam Chen', department: 'Software Eng.', points: 1210, accuracy: 88, streak: 5, quizzes: 11 },
  { id: 'p3', name: 'Sofia Alvarez', department: 'CS-101 Section B', points: 940, accuracy: 84, streak: 4, quizzes: 9 },
  { id: 'p4', name: 'Ethan Brooks', department: 'Data Science', points: 620, accuracy: 79, streak: 3, quizzes: 6 },
  { id: 'p5', name: 'Hannah Kim', department: 'CS-101 Section A', points: 340, accuracy: 74, streak: 2, quizzes: 4 },
  { id: 'p6', name: 'Omar Farooq', department: 'Computer Eng.', points: 180, accuracy: 71, streak: 1, quizzes: 2 },
];

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  profile,
  attempts,
  learnedTopics = [],
}) => {
  const [registeredUsers, setRegisteredUsers] = useState<
    {
      id: string;
      name: string;
      department: string;
      avatarDataUrl: string | null;
      points: number;
      quizzes: number;
      accuracy: number;
    }[]
  >([]);

  useEffect(() => {
    let active = true;
    fetch('/api/leaderboard')
      .then((res) => (res.ok ? res.json() : { users: [] }))
      .then((data) => {
        if (active && Array.isArray(data.users)) {
          setRegisteredUsers(data.users);
        }
      })
      .catch(() => {
        // fallback cleanly to local + cohort standings
      });
    return () => {
      active = false;
    };
  }, [attempts.length]);

  const metrics = computeDashboardMetrics(attempts);
  const gamification = computeGamification(
    attempts,
    learnedTopics.length,
    profile.dailyGoalTarget || 3
  );
  const achievementBonus = ACHIEVEMENTS.reduce(
    (sum, ach) => (ach.checkUnlocked(attempts, learnedTopics.length) ? sum + ach.pointsReward : sum),
    0
  );

  // Merge public registered student accounts (excluding current user id to avoid duplicate)
  const dbRows: CohortRow[] = registeredUsers
    .filter((u) => u.id !== profile.id)
    .map((u) => ({
      id: u.id,
      name: u.name,
      department: u.department,
      avatarDataUrl: u.avatarDataUrl,
      points: u.points,
      accuracy: u.accuracy,
      streak: u.quizzes > 0 ? 1 : 0,
      quizzes: u.quizzes,
    }));

  const currentUserRow: CohortRow = {
    id: profile.id || 'current-user',
    name: profile.name,
    department: profile.university,
    avatarDataUrl: profile.avatarDataUrl,
    points: gamification.totalXp,
    accuracy: metrics.accuracyPercentage,
    streak: metrics.streakDays,
    quizzes: metrics.totalQuizzes,
    isCurrentUser: true,
  };

  const standings: CohortRow[] = [...COHORT_PEERS, ...dbRows, currentUserRow].sort(
    (a, b) => b.points - a.points || b.accuracy - a.accuracy
  );

  const userRank = standings.findIndex((r) => r.isCurrentUser) + 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            Cohort Leaderboard
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Your rank updates live from assessment marks, reviewed modules, and unlocked achievements.
          </p>
        </div>

        <div className="flex items-center gap-6 text-right">
          <div>
            <div className="text-xs text-[var(--text-muted)]">Your Rank</div>
            <div className="text-xl font-semibold font-mono tabular-nums text-[#287C70] dark:text-[#75C9AE]">
              #{userRank}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)]">Total XP</div>
            <div className="text-xl font-semibold font-mono tabular-nums text-[var(--text-primary)]">
              {gamification.totalXp}
            </div>
          </div>
        </div>
      </div>

      {(!profile.showOnLeaderboard || profile.profileVisibility === 'private') && (
        <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-300">
          Your account privacy is currently set to hide your profile from public cohort rankings. You can adjust this anytime in Profile &gt; Account Privacy.
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-4 flex items-center gap-3.5">
          <div className="w-9 h-9 rounded-xl bg-[#E8A78C]/15 flex items-center justify-center shrink-0">
            <Trophy className="w-4.5 h-4.5 text-[#E8A78C]" />
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)]">Assessment XP</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-[var(--text-primary)]">
              {metrics.totalPoints}
            </div>
          </div>
        </div>
        <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-4 flex items-center gap-3.5">
          <div className="w-9 h-9 rounded-xl bg-[var(--bg-mint-soft)] flex items-center justify-center shrink-0">
            <Award className="w-4.5 h-4.5 text-[#287C70] dark:text-[#75C9AE]" />
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)]">Achievement Bonus</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-[var(--text-primary)]">
              +{achievementBonus}
            </div>
          </div>
        </div>
        <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-4 flex items-center gap-3.5">
          <div className="w-9 h-9 rounded-xl bg-[var(--bg-mint-soft)] flex items-center justify-center shrink-0">
            <Flame className="w-4.5 h-4.5 text-[#287C70] dark:text-[#75C9AE]" />
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)]">Active Streak</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-[var(--text-primary)]">
              {metrics.streakDays} {metrics.streakDays === 1 ? 'day' : 'days'}
            </div>
          </div>
        </div>
      </div>

      {/* Standings Table */}
      <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            CS-101 Cohort Standings
          </h2>
          <span className="text-xs text-[var(--text-muted)]">
            10 XP per mark + 25 XP per module + achievement bonuses
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-muted)]">
                <th className="py-3 px-5 font-medium w-16">Rank</th>
                <th className="py-3 px-4 font-medium">Student</th>
                <th className="py-3 px-4 font-medium text-right">Quizzes</th>
                <th className="py-3 px-4 font-medium text-right">Accuracy</th>
                <th className="py-3 px-4 font-medium text-right">Streak</th>
                <th className="py-3 px-5 font-medium text-right">Total XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {standings.map((row, idx) => (
                <tr
                  key={row.id}
                  className={
                    row.isCurrentUser
                      ? 'bg-[var(--bg-mint-soft)]/70'
                      : 'hover:bg-[var(--bg-elevated)]/60 transition-colors'
                  }
                >
                  <td className="py-3.5 px-5 font-mono tabular-nums text-xs font-semibold text-[var(--text-secondary)]">
                    #{idx + 1}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      {row.avatarDataUrl ? (
                        <img
                          src={row.avatarDataUrl}
                          alt={row.name}
                          className="w-7 h-7 rounded-lg object-cover border border-[var(--border-subtle)] shrink-0"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-lg bg-[var(--bg-mint-soft)] border border-[#287C70]/25 text-[11px] font-semibold text-[#287C70] dark:text-[#75C9AE] flex items-center justify-center shrink-0">
                          {row.name
                            .split(' ')
                            .map((p) => p[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div className="font-medium text-xs sm:text-sm text-[var(--text-primary)]">
                          {row.name} {row.isCurrentUser ? '(You)' : ''}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">{row.department}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-[var(--text-secondary)]">
                    {row.quizzes}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-[var(--text-secondary)]">
                    {row.quizzes > 0 ? `${row.accuracy}%` : '—'}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-[#D07A5B] dark:text-[#E8A78C]">
                    {row.streak}d
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono tabular-nums text-xs font-semibold text-[#287C70] dark:text-[#75C9AE]">
                    {row.points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
