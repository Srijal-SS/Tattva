// ============================================================
// TATTVA — Core Types
// ============================================================

// --- Categories ---

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  color: string;
  sortOrder: number;
}

// --- Lessons ---

export type MediaType = "video" | "image" | "text";

export interface Lesson {
  id: string;
  categoryId: string;
  title: string;
  slug: string;
  description: string;
  ageMin: number;
  ageMax: number;
  durationMinutes: number;
  thumbnailUrl?: string;
  mediaType: MediaType;
  mediaUrl?: string;
  sourceName?: string;
  sourceUrl?: string;
  content: string;
  challenge: string;
  points: number;
  badgeId?: string;
  published: boolean;
  sortOrder: number;
  // Joined data
  category?: Category;
  questions?: Question[];
}

// --- Questions ---

export interface QuestionOption {
  id: string;
  questionId: string;
  optionText: string;
  isCorrect: boolean;
  sortOrder: number;
}

export interface Question {
  id: string;
  lessonId: string;
  questionText: string;
  explanation: string;
  sortOrder: number;
  options: QuestionOption[];
}

// --- User Profile ---

export interface UserProfile {
  id: string;
  userId: string;
  name: string;
  age: number;
  avatar: string;
  points: number;
  streak: number;
  lastActiveDate: string | null;
  onboardingComplete: boolean;
  interests: string[];
  createdAt: string;
  updatedAt: string;
}

// --- Progress ---

export interface LessonProgress {
  id: string;
  userId: string;
  lessonId: string;
  completed: boolean;
  score: number;
  completedAt: string | null;
}

export interface ChallengeProgress {
  id: string;
  userId: string;
  lessonId: string;
  completed: boolean;
  completedAt: string | null;
}

// --- Badges ---

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  categorySlug: string;
  requirement: string;
}

export interface UserBadge {
  id: string;
  userId: string;
  badgeId: string;
  earnedAt: string;
  badge?: Badge;
}

// --- Daily Activity ---

export interface DailyActivity {
  id: string;
  userId: string;
  activityDate: string;
  pointsEarned: number;
  lessonsCompleted: number;
}

// --- Gamification Constants ---

export const POINTS = {
  LESSON_COMPLETE: 10,
  CORRECT_ANSWER: 5,
  CHALLENGE_COMPLETE: 10,
  DAILY_LEARNING: 5,
} as const;

// --- Onboarding ---

export interface OnboardingData {
  name: string;
  age: number;
  avatar: string;
  interests: string[];
}

// --- Demo State ---

export interface DemoState {
  profile: UserProfile;
  lessonProgress: Record<string, LessonProgress>;
  challengeProgress: Record<string, ChallengeProgress>;
  earnedBadges: UserBadge[];
  dailyActivity: DailyActivity[];
  /** Lessons written in the Studio. Optional so demo state saved before the Studio existed still loads. */
  authored?: AuthoredLesson[];
  /** Local usage log for Studio Insights. Never holds reflection text, only whether one was written. */
  events?: AnalyticsEvent[];
}

export type AnalyticsEventType = "visit" | "lesson_start" | "choice" | "lesson_finish" | "reflection" | "challenge_done";

export interface AnalyticsEvent {
  type: AnalyticsEventType;
  at: string;
  lessonId?: string;
  choiceId?: string;
}

/** A lesson written in the Studio, always as a scenario. */
export interface AuthoredLesson {
  lesson: Lesson;
  scenario: Scenario;
}

// --- Admin ---

export interface LessonFormData {
  title: string;
  slug: string;
  categoryId: string;
  description: string;
  ageMin: number;
  ageMax: number;
  durationMinutes: number;
  thumbnailUrl: string;
  mediaType: MediaType;
  mediaUrl: string;
  sourceName: string;
  sourceUrl: string;
  content: string;
  challenge: string;
  points: number;
  badgeId: string;
  published: boolean;
  questions: QuestionFormData[];
}

export interface QuestionFormData {
  questionText: string;
  explanation: string;
  options: QuestionOptionFormData[];
}

export interface QuestionOptionFormData {
  optionText: string;
  isCorrect: boolean;
}

// --- Avatars ---

export const AVATARS = [
  { id: "explorer", label: "Explorer", emoji: "🧭" },
  { id: "star", label: "Star", emoji: "⭐" },
  { id: "rocket", label: "Rocket", emoji: "🚀" },
  { id: "flower", label: "Flower", emoji: "🌸" },
  { id: "lightning", label: "Lightning", emoji: "⚡" },
  { id: "sun", label: "Sunshine", emoji: "☀️" },
  { id: "tree", label: "Tree", emoji: "🌳" },
  { id: "butterfly", label: "Butterfly", emoji: "🦋" },
] as const;

export type AvatarId = (typeof AVATARS)[number]["id"];

// --- Scenarios (decision-first lessons; see FEATURES.md) ---

/** Who a choice touches, and how. Consequences, never verdicts. */
export interface Ripple {
  who: string;
  effect: string;
}

export interface ScenarioChoice {
  id: string;
  text: string;
  outcome: string;
  ripples: Ripple[];
}

export interface Perspective {
  who: string;
  view: string;
}

export interface Scenario {
  lessonId: string;
  setting: string;
  setup: string[];
  prompt: string;
  choices: ScenarioChoice[];
  perspectives: Perspective[];
  principle: { title: string; body: string };
  reflection: string;
  /** Culture lessons label every claim so children can tell knowing from believing. */
  claims?: { kind: "fact" | "interpretation" | "tradition" | "belief"; text: string }[];
  sources?: { name: string; url: string }[];
  /** Optional curated video/media supporting the principle (never replaces the scenario). */
  video?: { title: string; url: string; source: string; ageNote: string; why?: string };
}
