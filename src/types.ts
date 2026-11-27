export type NavSection =
  | 'dashboard'
  | 'learn'
  | 'practice'
  | 'mock_tests'
  | 'playground'
  | 'ai_tutor'
  | 'question_bank'
  | 'leaderboard'
  | 'profile';

export type QuestionFormat =
  | 'mcq'
  | 'true_false'
  | 'predict_output'
  | 'find_error'
  | 'debug_code'
  | 'guess_output'
  | 'fill_blanks'
  | 'code_arrangement'
  | 'coding_challenge';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type TopicId =
  | 'variables_data_types'
  | 'operators_expressions'
  | 'type_conversion'
  | 'if_else'
  | 'nested_conditions'
  | 'switch_statements'
  | 'ternary_operators'
  | 'for_loops'
  | 'while_do_while'
  | 'nested_loops'
  | 'break_continue'
  | 'prefix_postfix'
  | 'functions'
  | 'arrays'
  | 'char_ascii'
  | 'number_systems';

export interface TopicInfo {
  id: TopicId;
  order: number;
  title: string;
  summary: string;
  keyConcept: string;
  exampleCode: string;
  exampleNote: string;
}

export interface DryRunStep {
  step: number;
  line: string;
  statement: string;
  variables: string;
  output: string;
}

export interface TestCaseSpec {
  id: string;
  stdin: string;
  expectedOutput: string;
  isHidden?: boolean;
}

export interface BaseQuestion {
  id: string;
  format: QuestionFormat;
  topicId: TopicId;
  difficulty: DifficultyLevel;
  marks: number;
  title: string;
  prompt: string;
  explanation: string;
  conceptExample?: string;
}

export interface McqQuestion extends BaseQuestion {
  format: 'mcq';
  code?: string;
  options: [string, string, string, string];
  correctIndex: number;
  optionExplanations: [string, string, string, string];
}

export interface TrueFalseQuestion extends BaseQuestion {
  format: 'true_false';
  statement: string;
  code?: string;
  correctAnswer: boolean;
  justificationKeywords: string[];
  modelJustification: string;
}

export interface PredictOutputQuestion extends BaseQuestion {
  format: 'predict_output';
  code: string;
  stdin?: string;
  expectedOutput: string;
  dryRunSteps: DryRunStep[];
}

export interface GuessOutputQuestion extends BaseQuestion {
  format: 'guess_output';
  code: string;
  expectedOutput: string;
  dryRunSteps: DryRunStep[];
}

export interface FindErrorQuestion extends BaseQuestion {
  format: 'find_error';
  buggyCode: string;
  errorLineNumber: number;
  errorOptions: [string, string, string, string];
  correctErrorOptionIndex: number;
  errorType: 'Syntax Error' | 'Logic Error' | 'Runtime Error' | 'Type Error';
}

export interface DebugCodeQuestion extends BaseQuestion {
  format: 'debug_code';
  buggyCode: string;
  bugLineNumber: number;
  bugSummary: string;
  correctedCode: string;
  testCases: TestCaseSpec[];
}

export interface FillBlanksQuestion extends BaseQuestion {
  format: 'fill_blanks';
  codeTemplate: string;
  blanks: {
    id: string;
    hint: string;
    acceptedAnswers: string[];
  }[];
}

export interface CodeArrangementQuestion extends BaseQuestion {
  format: 'code_arrangement';
  orderedLines: string[];
  initialOrder: number[];
}

export interface CodingChallengeQuestion extends BaseQuestion {
  format: 'coding_challenge';
  starterCode: string;
  sampleInput: string;
  sampleOutput: string;
  constraints: string;
  referenceSolution: string;
  testCases: TestCaseSpec[];
}

export type Question =
  | McqQuestion
  | TrueFalseQuestion
  | PredictOutputQuestion
  | FindErrorQuestion
  | GuessOutputQuestion
  | DebugCodeQuestion
  | FillBlanksQuestion
  | CodeArrangementQuestion
  | CodingChallengeQuestion;

export type WhitespaceMode = 'trim' | 'exact' | 'ignore_whitespace';
export type ThemeMode = 'dark' | 'light';

export interface StudentAnswerPayload {
  mcqIndex?: number;
  tfChoice?: boolean | null;
  tfJustification?: string;
  textOutput?: string;
  whitespaceMode?: WhitespaceMode;
  errorLine?: number;
  errorReasonIndex?: number;
  code?: string;
  bugDescription?: string;
  blankValues?: string[];
  arrangedOrder?: number[];
}

export interface QuestionEvaluation {
  questionId: string;
  attempted: boolean;
  isCorrect: boolean;
  marksEarned: number;
  maxMarks: number;
  tfSelectionCorrect?: boolean;
  tfJustificationScore?: number;
  tfMatchedKeywords?: string[];
  errorLineCorrect?: boolean;
  errorReasonCorrect?: boolean;
  blankResults?: boolean[];
  testCaseResults?: {
    id: string;
    passed: boolean;
    stdin: string;
    expectedOutput: string;
    actualOutput: string;
    error?: string;
    isHidden?: boolean;
  }[];
  compileError?: string;
  runtimeError?: string;
}

export interface AssessmentAttempt {
  id: string;
  mode: 'practice' | 'mock_exam';
  title: string;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  totalMarks: number;
  marksObtained: number;
  percentage: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  questionIds: string[];
  answers: Record<string, StudentAnswerPayload>;
  evaluations: Record<string, QuestionEvaluation>;
  topicBreakdown: {
    topicId: TopicId;
    total: number;
    correct: number;
    marksEarned: number;
    maxMarks: number;
  }[];
}

export interface ActiveMockExamState {
  id: string;
  title: string;
  questionIds: string[];
  durationMinutes: number;
  startedAtMs: number;
  remainingSeconds: number;
  currentIndex: number;
  answers: Record<string, StudentAnswerPayload>;
  markedForReview: string[];
}

export interface UserProfile {
  id?: string;
  username: string;
  email: string;
  pendingEmail?: string | null;
  name: string;
  avatarDataUrl: string | null;
  studentId: string;
  university: string;
  degreeProgram: string;
  semester: string;
  bio: string;
  learningGoals: string;
  track: string;
  themePreference: ThemeMode;
  defaultWhitespaceMode: WhitespaceMode;
  preferredDifficulty: DifficultyLevel | 'All';
  editorFontSize: 'sm' | 'md' | 'lg';
  notifyDailyGoal: boolean;
  notifyStreakReminder: boolean;
  notifyWeeklyDigest: boolean;
  profileVisibility: 'cohort' | 'private';
  showOnLeaderboard: boolean;
  dailyGoalTarget: number;
  createdAt: string;
}

export interface AchievementSpec {
  id: string;
  title: string;
  description: string;
  pointsReward: number;
  checkUnlocked: (attempts: AssessmentAttempt[], learnedTopicsCount: number) => boolean;
}

export interface AiTutorSeed {
  mode: 'concept' | 'line_by_line' | 'error' | 'generate' | 'hint' | 'wrong_answer';
  code?: string;
  error?: string;
  topicTitle?: string;
  questionTitle?: string;
  prompt?: string;
  nonce: number;
}
