import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  ClipboardCheck,
  Flame,
  Play,
  Sparkles,
  Target,
  Terminal,
  TrendingUp,
} from 'lucide-react';
import {
  ActiveMockExamState,
  AssessmentAttempt,
  NavSection,
  TopicId,
  UserProfile,
} from '../types';
import { TOPICS } from '../data/topics';
import {
  computeDashboardMetrics,
  computeGamification,
  formatDuration,
} from '../utils/evaluation';
import { ArcticHero3D } from './ArcticHero3D';

interface DashboardViewProps {
  profile: UserProfile;
  attempts: AssessmentAttempt[];
  learnedTopics: TopicId[];
  activeMockExam: ActiveMockExamState | null;
  onNavigate: (section: NavSection) => void;
  onStartTopicPractice: (topicId: TopicId) => void;
  onStartTopicLearn: (topicId: TopicId) => void;
  onReviewAttempt: (attempt: AssessmentAttempt) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  attempts,
  learnedTopics,
  activeMockExam,
  onNavigate,
  onStartTopicPractice,
  onStartTopicLearn,
  onReviewAttempt,
}) => {
  const metrics = computeDashboardMetrics(attempts);
  const gamification = computeGamification(
    attempts,
    learnedTopics.length,
    profile.dailyGoalTarget || 3
  );

  // Recommend topics based on real performance
  const weakOrNextTopics = [...metrics.topicStats]
    .sort((a, b) => {
      if (a.attempted > 0 && b.attempted > 0) return a.accuracy - b.accuracy;
      if (a.attempted > 0 && a.accuracy < 75) return -1;
      if (b.attempted > 0 && a.accuracy < 75) return 1;
      return a.attempted - b.attempted;
    })
    .slice(0, 4);

  const attemptedTopics = metrics.topicStats.filter((t) => t.attempted > 0);
  const strongTopics = attemptedTopics
    .filter((t) => t.accuracy >= 80)
    .sort((a, b) => b.accuracy - a.accuracy)
    .slice(0, 4);
  const weakTopics = attemptedTopics
    .filter((t) => t.accuracy < 70)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 4);

  const nextLearnTopic =
    TOPICS.find((t) => !learnedTopics.includes(t.id)) ?? TOPICS[0];

  const handleContinueLearning = () => {
    if (activeMockExam) {
      onNavigate('mock_tests');
      return;
    }
    onStartTopicLearn(nextLearnTopic.id);
  };

  const hasWeeklyActivity = gamification.weeklySeries.some((d) => d.quizzes > 0);
  const curriculumPct = Math.round((learnedTopics.length / TOPICS.length) * 100);

  return (
    <div className="space-y-7">
      {/* Compact Welcome Hero with Interactive 3D C++ Illustration */}
      <section className="arctic-glass rounded-2xl border border-[var(--border-subtle)] p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold tracking-wide text-[#287C70] dark:text-[#75C9AE]">
              {profile.track} · {profile.university}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] text-balance">
              Welcome back, {profile.name}
            </h1>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-xl">
              {attempts.length === 0
                ? 'Master C++ Programming Fundamentals with guided dry-run lessons, 9 interactive assessment formats, sandboxed C++ execution, and timed mock exams.'
                : `You have completed ${metrics.totalQuizzes} graded ${
                    metrics.totalQuizzes === 1 ? 'assessment' : 'assessments'
                  }, earned ${gamification.totalXp} XP, and reviewed ${learnedTopics.length} of ${TOPICS.length} core curriculum modules.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleContinueLearning}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#287C70] hover:bg-[#1F645A] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287C70]"
            >
              <span>{activeMockExam ? 'Resume Mock Exam' : 'Continue Learning'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('playground')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[var(--text-primary)] text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Terminal className="w-4 h-4 text-[#287C70] dark:text-[#75C9AE]" />
              <span>Playground</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ai_tutor')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[var(--text-primary)] text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4 text-[#E8A78C]" />
              <span>AI Tutor</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <ArcticHero3D className="h-[200px] sm:h-[225px] w-full shadow-inner" />
        </div>
      </section>

      {/* Four Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="arctic-card arctic-card-hover rounded-2xl border border-[var(--border-subtle)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Total Quizzes Attempted
            </span>
            <div className="w-8 h-8 rounded-xl bg-[var(--bg-mint-soft)] flex items-center justify-center">
              <ClipboardCheck className="w-4 h-4 text-[#287C70] dark:text-[#75C9AE]" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold font-mono tabular-nums text-[var(--text-primary)]">
            {metrics.totalQuizzes}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">
            Practice sessions &amp; mock exams
          </div>
        </div>

        <div className="arctic-card arctic-card-hover rounded-2xl border border-[var(--border-subtle)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Average Score
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#75C9AE]/20 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-[#287C70] dark:text-[#75C9AE]" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold font-mono tabular-nums text-[var(--text-primary)]">
            {metrics.totalQuizzes > 0 ? `${metrics.averageScore}%` : '—'}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">
            Across all completed assessments
          </div>
        </div>

        <div className="arctic-card arctic-card-hover rounded-2xl border border-[var(--border-subtle)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Accuracy Percentage
            </span>
            <div className="w-8 h-8 rounded-xl bg-[var(--bg-mint-soft)] flex items-center justify-center">
              <Target className="w-4 h-4 text-[#287C70] dark:text-[#75C9AE]" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold font-mono tabular-nums text-[var(--text-primary)]">
            {metrics.totalQuizzes > 0 ? `${metrics.accuracyPercentage}%` : '—'}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">
            Verified question-level precision
          </div>
        </div>

        <div className="arctic-card arctic-card-hover rounded-2xl border border-[var(--border-subtle)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Learning Streak
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#E8A78C]/20 flex items-center justify-center">
              <Flame className="w-4 h-4 text-[#C77A57] dark:text-[#E8A78C]" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold font-mono tabular-nums text-[var(--text-primary)]">
            {metrics.streakDays} {metrics.streakDays === 1 ? 'day' : 'days'}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">
            Consecutive active study days
          </div>
        </div>
      </div>

      {/* Weekly Activity Chart & Learning Progress Visualization */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Weekly Activity Chart */}
        <div className="lg:col-span-7 arctic-card rounded-2xl border border-[var(--border-subtle)] p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Weekly Activity Chart
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Daily average score and completed assessments over the last 7 days
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums font-semibold text-[#287C70] dark:text-[#75C9AE]">
              {gamification.weeklySeries.reduce((s, d) => s + d.quizzes, 0)} sessions this week
            </span>
          </div>

          {!hasWeeklyActivity ? (
            <div className="h-44 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] flex flex-col items-center justify-center text-center px-4">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                No weekly activity recorded yet
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1 max-w-sm">
                Complete a practice session or mock test to visualize your 7-day learning curve here.
              </p>
            </div>
          ) : (
            <div className="pt-2">
              <svg
                viewBox="0 0 560 185"
                className="w-full h-44 overflow-visible"
                role="img"
                aria-label="7-day performance bar chart"
              >
                {[0, 50, 100].map((tick) => {
                  const y = 140 - (tick / 100) * 115;
                  return (
                    <g key={tick}>
                      <line
                        x1={32}
                        y1={y}
                        x2={548}
                        y2={y}
                        stroke="currentColor"
                        className="text-[var(--border-subtle)]"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={24}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-[var(--text-muted)] text-[10px] font-mono"
                      >
                        {tick}%
                      </text>
                    </g>
                  );
                })}

                {gamification.weeklySeries.map((day, i) => {
                  const slotW = (548 - 44) / 7;
                  const barW = 34;
                  const x = 44 + i * slotW + (slotW - barW) / 2;
                  const barH = day.quizzes > 0 ? Math.max(10, (day.avgScore / 100) * 115) : 5;
                  const y = 140 - barH;
                  const fillColor =
                    day.quizzes === 0
                      ? 'rgba(117, 201, 174, 0.22)'
                      : day.avgScore >= 75
                      ? '#287C70'
                      : day.avgScore >= 50
                      ? '#75C9AE'
                      : '#E8A78C';

                  return (
                    <g key={day.dateKey}>
                      <rect
                        x={x}
                        y={y}
                        width={barW}
                        height={barH}
                        rx={7}
                        fill={fillColor}
                      />
                      {day.quizzes > 0 && (
                        <text
                          x={x + barW / 2}
                          y={y - 6}
                          textAnchor="middle"
                          className="fill-[var(--text-primary)] text-[10px] font-mono font-semibold"
                        >
                          {day.avgScore}%
                        </text>
                      )}
                      <text
                        x={x + barW / 2}
                        y={162}
                        textAnchor="middle"
                        className="fill-[var(--text-muted)] text-[11px]"
                      >
                        {day.dayLabel}
                      </text>
                      <text
                        x={x + barW / 2}
                        y={176}
                        textAnchor="middle"
                        className="fill-[var(--text-muted)] text-[9px] font-mono"
                      >
                        {day.quizzes > 0 ? `${day.quizzes}q` : '—'}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>

        {/* Learning Progress Visualization */}
        <div className="lg:col-span-5 arctic-card rounded-2xl border border-[var(--border-subtle)] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[var(--bg-mint-soft)] flex items-center justify-center">
                <Award className="w-4 h-4 text-[#287C70] dark:text-[#75C9AE]" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Learning Progress
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Level {gamification.level} · {gamification.levelTitle}
                </p>
              </div>
            </div>
            <span className="text-xs font-mono tabular-nums font-bold text-[#287C70] dark:text-[#75C9AE]">
              {gamification.totalXp} XP
            </span>
          </div>

          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  XP to Level {gamification.level + 1}
                </span>
                <span className="font-mono tabular-nums text-[var(--text-muted)]">
                  {gamification.xpIntoLevel}/{gamification.xpForNextLevel} XP
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#287C70] dark:bg-[#75C9AE] transition-all"
                  style={{ width: `${gamification.levelProgressPct}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  Curriculum Modules Reviewed
                </span>
                <span className="font-mono tabular-nums text-[#287C70] dark:text-[#75C9AE]">
                  {learnedTopics.length} / {TOPICS.length} ({curriculumPct}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#75C9AE] transition-all"
                  style={{ width: `${curriculumPct}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  Daily Quiz Goal
                </span>
                <span className="font-mono tabular-nums text-[#C77A57] dark:text-[#E8A78C]">
                  {gamification.todayQuizzes} / {gamification.dailyGoalTarget} today
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#E8A78C] transition-all"
                  style={{ width: `${gamification.dailyProgressPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Strong vs Weak Topics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)]">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-1.5">
              <div className="text-[11px] font-semibold text-[#287C70] dark:text-[#75C9AE]">
                Strong Topics (80%+)
              </div>
              {strongTopics.length === 0 ? (
                <p className="text-[11px] text-[var(--text-muted)]">
                  Score 80%+ on drills to unlock mastered topics.
                </p>
              ) : (
                <ul className="space-y-1">
                  {strongTopics.map((t) => (
                    <li
                      key={t.topicId}
                      className="text-[11px] flex items-center justify-between gap-2 text-[var(--text-secondary)]"
                    >
                      <span className="truncate">{t.title}</span>
                      <span className="font-mono tabular-nums text-[#287C70] dark:text-[#75C9AE] font-semibold">
                        {t.accuracy}%
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-1.5">
              <div className="text-[11px] font-semibold text-[#C77A57] dark:text-[#E8A78C]">
                Needs Focus (&lt;70%)
              </div>
              {weakTopics.length === 0 ? (
                <p className="text-[11px] text-[var(--text-muted)]">
                  {attemptedTopics.length === 0
                    ? 'Complete quizzes to detect topics needing review.'
                    : 'No weak topics detected across attempted modules.'}
                </p>
              ) : (
                <ul className="space-y-1">
                  {weakTopics.map((t) => (
                    <li
                      key={t.topicId}
                      className="text-[11px] flex items-center justify-between gap-2 text-[var(--text-secondary)]"
                    >
                      <button
                        type="button"
                        onClick={() => onStartTopicPractice(t.topicId)}
                        className="truncate text-left hover:text-[#287C70] dark:hover:text-[#75C9AE]"
                      >
                        {t.title}
                      </button>
                      <span className="font-mono tabular-nums text-[#C77A57] dark:text-[#E8A78C] font-semibold">
                        {t.accuracy}%
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Split: Recent Quiz Attempts + Recommended Lessons */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Quiz Attempts */}
        <div className="lg:col-span-2 arctic-card rounded-2xl border border-[var(--border-subtle)] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Recent Quiz Attempts
            </h2>
            <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
              {attempts.length} recorded
            </span>
          </div>

          {attempts.length === 0 ? (
            <div className="p-8 text-center space-y-3 my-auto">
              <p className="text-sm text-[var(--text-secondary)] font-medium">
                No completed quizzes or mock exams yet.
              </p>
              <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
                Your scores, accuracy trends, and question-by-question dry-run reviews will appear here after your first session.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('practice')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#287C70] hover:bg-[#1F645A] text-white text-xs font-medium transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Start First Practice Session</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)] bg-[var(--bg-elevated)]">
                    <th className="py-2.5 px-5 font-medium">Assessment</th>
                    <th className="py-2.5 px-3 font-medium">Mode</th>
                    <th className="py-2.5 px-3 font-medium text-right">Score</th>
                    <th className="py-2.5 px-3 font-medium text-right">Time</th>
                    <th className="py-2.5 px-5 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {attempts.slice(0, 6).map((a) => (
                    <tr key={a.id} className="hover:bg-[var(--bg-elevated)]/60 transition-colors">
                      <td className="py-3 px-5">
                        <div className="font-medium text-[var(--text-primary)] text-xs sm:text-sm">
                          {a.title}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {new Date(a.completedAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-[var(--text-muted)] whitespace-nowrap">
                        {a.mode === 'mock_exam' ? 'Mock Exam' : 'Practice'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs">
                        <span
                          className={
                            a.percentage >= 75
                              ? 'text-[#287C70] dark:text-[#75C9AE] font-semibold'
                              : a.percentage >= 50
                              ? 'text-[#C77A57] dark:text-[#E8A78C] font-semibold'
                              : 'text-rose-600 dark:text-rose-400 font-semibold'
                          }
                        >
                          {a.percentage}%
                        </span>
                        <span className="text-[var(--text-muted)] block text-[11px]">
                          {a.marksObtained}/{a.totalMarks}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-[var(--text-muted)]">
                        {formatDuration(a.durationSeconds)}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => onReviewAttempt(a)}
                          className="text-xs font-semibold text-[#287C70] dark:text-[#75C9AE] hover:underline whitespace-nowrap shrink-0"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recommended Lessons */}
        <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Recommended Lessons
            </h2>
            <span className="text-xs text-[var(--text-muted)]">Personalized</span>
          </div>
          <div className="space-y-3">
            {weakOrNextTopics.map((item) => {
              const topic = TOPICS.find((t) => t.id === item.topicId)!;
              return (
                <div
                  key={item.topicId}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 space-y-2.5"
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      {topic.order}. {topic.title}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] line-clamp-2">
                      {item.attempted > 0
                        ? `Current accuracy: ${item.accuracy}% (${item.correct}/${item.attempted} solved)`
                        : topic.summary}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => onStartTopicPractice(item.topicId)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#287C70] hover:bg-[#1F645A] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                    >
                      <Play className="w-3 h-3" />
                      <span>Start Session</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartTopicLearn(item.topicId)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[#287C70] dark:hover:text-[#75C9AE] transition-colors whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Read Guide</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Topic-Wise Performance Matrix (All 16 Topics) */}
      <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Topic-Wise Performance (16 Core Topics)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Live accuracy computed directly from your completed questions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('question_bank')}
            className="text-xs font-semibold text-[#287C70] dark:text-[#75C9AE] hover:underline"
          >
            Browse Question Bank
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {metrics.topicStats.map((ts, idx) => (
            <button
              key={ts.topicId}
              type="button"
              onClick={() => onStartTopicPractice(ts.topicId)}
              className="text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[#287C70]/50 p-3.5 space-y-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287C70]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                  {idx + 1}. {ts.title}
                </span>
                <span className="text-xs font-mono tabular-nums text-[var(--text-muted)] shrink-0">
                  {ts.attempted > 0 ? `${ts.accuracy}%` : '—'}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/80 dark:bg-[#0D1E1A] overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    ts.attempted === 0
                      ? 'bg-[#75C9AE]/30'
                      : ts.accuracy >= 75
                      ? 'bg-[#287C70] dark:bg-[#75C9AE]'
                      : ts.accuracy >= 50
                      ? 'bg-[#75C9AE]'
                      : 'bg-[#E8A78C]'
                  }`}
                  style={{ width: `${ts.attempted > 0 ? ts.accuracy : 0}%` }}
                />
              </div>
              <div className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                {ts.attempted > 0
                  ? `${ts.correct}/${ts.attempted} correct`
                  : 'Not yet attempted'}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
