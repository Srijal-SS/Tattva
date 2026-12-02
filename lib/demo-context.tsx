"use client";

import React, { createContext, useContext, useState, useCallback, useEffect, useMemo, useRef } from "react";
import {
  DemoState,
  UserProfile,
  LessonProgress,
  ChallengeProgress,
  UserBadge,
  POINTS,
  AuthoredLesson,
  AnalyticsEvent,
  AnalyticsEventType,
  Lesson,
  Scenario,
} from "@/types";
import { lessons as seedLessons } from "@/lib/data/seed-lessons";
import { scenarios as seedScenarios } from "@/lib/data/seed-scenarios";
import { badges } from "@/lib/data/seed-badges";
import { categories } from "@/lib/data/seed-categories";
import { createClient } from "@/lib/supabase/client";
import type { Database, Json } from "@/lib/supabase/database.types";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];

// ============================================================
// Default demo profile (Aarav)
// ============================================================

const DEFAULT_PROFILE: UserProfile = {
  id: "demo-profile",
  userId: "demo-user",
  name: "Aarav",
  age: 12,
  avatar: "explorer",
  points: 120,
  streak: 4,
  lastActiveDate: new Date().toISOString().split("T")[0],
  onboardingComplete: true,
  interests: ["values", "culture", "civic-sense", "life-skills"],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const DEFAULT_PROGRESS: Record<string, LessonProgress> = {
  "lesson-2": {
    id: "lp-2",
    userId: "demo-user",
    lessonId: "lesson-2",
    completed: true,
    score: 10,
    completedAt: new Date(Date.now() - 4 * 86400000).toISOString(),
  },
  "lesson-3": {
    id: "lp-3",
    userId: "demo-user",
    lessonId: "lesson-3",
    completed: true,
    score: 15,
    completedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
  "lesson-4": {
    id: "lp-4",
    userId: "demo-user",
    lessonId: "lesson-4",
    completed: true,
    score: 10,
    completedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  "lesson-5": {
    id: "lp-5",
    userId: "demo-user",
    lessonId: "lesson-5",
    completed: true,
    score: 15,
    completedAt: new Date(Date.now() - 1 * 86400000).toISOString(),
  },
  "lesson-9": {
    id: "lp-9",
    userId: "demo-user",
    lessonId: "lesson-9",
    completed: true,
    score: 10,
    completedAt: new Date(Date.now() - 1 * 86400000).toISOString(),
  },
};

const DEFAULT_CHALLENGE_PROGRESS: Record<string, ChallengeProgress> = {
  "lesson-2": {
    id: "cp-2",
    userId: "demo-user",
    lessonId: "lesson-2",
    completed: true,
    completedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
  "lesson-3": {
    id: "cp-3",
    userId: "demo-user",
    lessonId: "lesson-3",
    completed: true,
    completedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
};

const DEFAULT_BADGES: UserBadge[] = [
  {
    id: "ub-1",
    userId: "demo-user",
    badgeId: "badge-civic",
    earnedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    badge: badges.find((b) => b.id === "badge-civic"),
  },
];

function eventsFromProgress(lp: Record<string, LessonProgress>, cp: Record<string, ChallengeProgress>): AnalyticsEvent[] {
  const done = <T extends { completed: boolean; completedAt: string | null }>(p: T) => p.completed && !!p.completedAt;
  const lessonEvents = Object.values(lp).filter(done).flatMap((p) => [
    { type: "visit" as const, at: p.completedAt! },
    { type: "lesson_start" as const, at: p.completedAt!, lessonId: p.lessonId },
    { type: "lesson_finish" as const, at: p.completedAt!, lessonId: p.lessonId },
  ]);
  const challengeEvents = Object.values(cp).filter(done).map((p) => ({ type: "challenge_done" as const, at: p.completedAt!, lessonId: p.lessonId }));
  return [...lessonEvents, ...challengeEvents].sort((a, b) => a.at.localeCompare(b.at));
}

const DEFAULT_EVENTS: AnalyticsEvent[] = eventsFromProgress(DEFAULT_PROGRESS, DEFAULT_CHALLENGE_PROGRESS);

function backfill(st: DemoState): AnalyticsEvent[] {
  const log = st.events ?? [];
  const has = (type: string, id?: string) => log.some((e) => e.type === type && e.lessonId === id);
  const missing = eventsFromProgress(st.lessonProgress, st.challengeProgress).filter((e) =>
    e.type === "challenge_done" ? !has("challenge_done", e.lessonId) : e.type === "visit" ? false : !has("lesson_finish", e.lessonId)
  );
  const visits = missing.filter((e) => e.type === "lesson_finish").map((e) => ({ type: "visit" as const, at: e.at }));
  return [...log, ...missing, ...visits].sort((a, b) => a.at.localeCompare(b.at));
}

const MAX_EVENTS = 2000;
const withEvent = (prev: DemoState, e: Omit<AnalyticsEvent, "at">): DemoState => ({
  ...prev,
  events: [...(prev.events ?? []), { ...e, at: new Date().toISOString() }].slice(-MAX_EVENTS),
});
const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

const STORAGE_KEY = "tattva-demo-state-v2";

function defaultDemoState(): DemoState {
  return {
    profile: DEFAULT_PROFILE,
    lessonProgress: DEFAULT_PROGRESS,
    challengeProgress: DEFAULT_CHALLENGE_PROGRESS,
    earnedBadges: DEFAULT_BADGES,
    dailyActivity: [],
    authored: [],
    events: DEFAULT_EVENTS,
  };
}

function loadDemoFromStorage(): DemoState {
  let base = defaultDemoState();
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as DemoState;
      base = { ...parsed, events: backfill(parsed) };
    }
  } catch {
    // Use defaults
  }
  return (base.events ?? []).some((e) => e.type === "visit" && isToday(e.at)) ? base : withEvent(base, { type: "visit" });
}

function profileFromRow(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    userId: row.id,
    name: row.name,
    age: row.age,
    avatar: row.avatar,
    points: row.points,
    streak: row.streak,
    lastActiveDate: row.last_active_date,
    onboardingComplete: row.onboarding_complete,
    interests: row.interests,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** PostgREST builders are lazy thenables; awaiting here guarantees the HTTP request actually fires. */
async function persist<T extends { error: unknown }>(label: string, query: PromiseLike<T>): Promise<void> {
  try {
    const { error } = await query;
    if (error) console.error(`[Tattva Supabase] ${label}:`, error);
  } catch (err) {
    console.error(`[Tattva Supabase] ${label}:`, err);
  }
}

// ============================================================
// Context Types
// ============================================================

interface DemoContextType {
  isDemo: boolean;
  isAdmin: boolean;
  userEmail: string | null;
  ready: boolean;
  state: DemoState;

  // Profile & Auth
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  signOut: () => Promise<void>;
  syncAuth: () => Promise<void>;

  // Lesson progress
  completeLesson: (lessonId: string, score: number) => void;
  isLessonCompleted: (lessonId: string) => boolean;
  getLessonProgress: (lessonId: string) => LessonProgress | undefined;

  // Challenge progress
  completeChallenge: (lessonId: string) => void;
  isChallengeCompleted: (lessonId: string) => boolean;

  // Badges
  earnBadge: (badgeId: string) => void;
  hasBadge: (badgeId: string) => boolean;
  checkAndAwardBadges: (justCompletedId?: string) => string | null;

  // Stats
  getCompletedLessonCount: () => number;
  getCompletedChallengeCount: () => number;
  /** Days in a row, ending today or yesterday, on which a lesson or real-life challenge was finished. */
  getStreak: () => number;
  getCategoryProgress: (categorySlug: string) => {
    completed: number;
    total: number;
    percentage: number;
  };

  // Data: built-in lessons plus the ones written in the Studio
  lessons: Lesson[];
  scenarios: Record<string, Scenario>;

  // Insights: log a usage event (no personal text)
  track: (type: AnalyticsEventType, data?: { lessonId?: string; choiceId?: string }) => void;
  clearEvents: () => void;

  // Studio
  saveAuthored: (item: AuthoredLesson) => void;
  deleteAuthored: (lessonId: string) => void;
  categories: typeof categories;
  badges: typeof badges;

  // Reset
  resetDemo: () => void;
}

const DemoContext = createContext<DemoContextType | null>(null);

// ============================================================
// Provider
// ============================================================

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [communityAuthored, setCommunityAuthored] = useState<AuthoredLesson[]>([]);
  const [state, setState] = useState<DemoState>(defaultDemoState);
  const [ready, setReady] = useState(false);

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const authUserIdRef = useRef(authUserId);
  useEffect(() => {
    authUserIdRef.current = authUserId;
  }, [authUserId]);

  const loadSupabaseState = useCallback(
    async (userId: string, email: string | null, metaName?: string | null, admin = false) => {
      if (!supabase) return;
      const eventsQuery = admin
        ? supabase.from("analytics_events").select("*").order("at", { ascending: true }).limit(MAX_EVENTS)
        : supabase.from("analytics_events").select("*").eq("user_id", userId).order("at", { ascending: true }).limit(MAX_EVENTS);
      const [profileRes, lpRes, cpRes, badgeRes, authoredRes, eventRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
        supabase.from("lesson_progress").select("*").eq("user_id", userId),
        supabase.from("challenge_progress").select("*").eq("user_id", userId),
        supabase.from("user_badges").select("*").eq("user_id", userId),
        supabase.from("authored_lessons").select("*"),
        eventsQuery,
      ]);

      const cleanMeta = metaName?.trim() || null;
      const fallbackName = cleanMeta ?? (email ? email.split("@")[0].replace(/^./, (c) => c.toUpperCase()) : "Explorer");

      let profileRow = profileRes.data;
      if (!profileRow) {
        const inserted = await supabase
          .from("profiles")
          .upsert({ id: userId, name: fallbackName }, { onConflict: "id" })
          .select("*")
          .single();
        profileRow = inserted.data;
      }

      const lessonProgress: Record<string, LessonProgress> = {};
      for (const row of lpRes.data ?? []) {
        lessonProgress[row.lesson_id] = {
          id: row.id,
          userId: row.user_id,
          lessonId: row.lesson_id,
          completed: row.completed,
          score: row.score,
          completedAt: row.completed_at,
        };
      }

      const challengeProgress: Record<string, ChallengeProgress> = {};
      for (const row of cpRes.data ?? []) {
        challengeProgress[row.lesson_id] = {
          id: row.id,
          userId: row.user_id,
          lessonId: row.lesson_id,
          completed: row.completed,
          completedAt: row.completed_at,
        };
      }

      const earnedBadges: UserBadge[] = (badgeRes.data ?? []).map((row) => ({
        id: row.id,
        userId: row.user_id,
        badgeId: row.badge_id,
        earnedAt: row.earned_at,
        badge: badges.find((b) => b.id === row.badge_id),
      }));

      const allAuthored = authoredRes.data ?? [];
      const mine: AuthoredLesson[] = [];
      const othersPublished: AuthoredLesson[] = [];
      for (const row of allAuthored) {
        const item: AuthoredLesson = {
          lesson: row.lesson as unknown as Lesson,
          scenario: row.scenario as unknown as Scenario,
        };
        if (admin || row.user_id === userId) mine.push(item);
        else if (row.published) othersPublished.push(item);
      }

      let events: AnalyticsEvent[] = (eventRes.data ?? []).map((row) => ({
        type: row.type as AnalyticsEventType,
        at: row.at,
        ...(row.lesson_id ? { lessonId: row.lesson_id } : {}),
        ...(row.choice_id ? { choiceId: row.choice_id } : {}),
      }));

      if (!events.some((e) => e.type === "visit" && isToday(e.at))) {
        const nowIso = new Date().toISOString();
        events = [...events, { type: "visit" as const, at: nowIso }].slice(-MAX_EVENTS);
        void persist("visit.analytics_events", supabase.from("analytics_events").insert({ user_id: userId, type: "visit", at: nowIso }));
      }

      const nowIsoFallback = new Date().toISOString();
      const nextState: DemoState = {
        profile: profileRow
          ? profileFromRow(profileRow)
          : {
              id: userId,
              userId,
              name: fallbackName,
              age: 11,
              avatar: "explorer",
              points: 0,
              streak: 0,
              lastActiveDate: null,
              onboardingComplete: false,
              interests: ["values", "culture", "civic-sense", "life-skills"],
              createdAt: nowIsoFallback,
              updatedAt: nowIsoFallback,
            },
        lessonProgress,
        challengeProgress,
        earnedBadges,
        dailyActivity: [],
        authored: mine,
        events,
      };

      setAuthUserId(userId);
      setIsAdminUser(admin);
      setUserEmail(email);
      setCommunityAuthored(othersPublished);
      setState(nextState);
      setReady(true);
    },
    [supabase]
  );

  // Initial load + auth listener
  useEffect(() => {
    let active = true;

    const loadDemo = async () => {
      let publishedExtras: AuthoredLesson[] = [];
      if (supabase) {
        const { data } = await supabase.from("authored_lessons").select("*").eq("published", true);
        publishedExtras = (data ?? []).map((row) => ({
          lesson: row.lesson as unknown as Lesson,
          scenario: row.scenario as unknown as Scenario,
        }));
      }
      if (!active) return;
      setAuthUserId(null);
      setIsAdminUser(false);
      setUserEmail(null);
      setCommunityAuthored(publishedExtras);
      setState(loadDemoFromStorage());
      setReady(true);
    };

    const init = async () => {
      if (!supabase) {
        await loadDemo();
        return;
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!active) return;
      if (user) {
        const admin = user.app_metadata?.role === "admin";
        await loadSupabaseState(user.id, user.email ?? null, (user.user_metadata?.name as string | undefined) ?? null, admin);
      } else {
        await loadDemo();
      }
    };

    void init();

    if (!supabase) return () => { active = false; };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") return;
      if (event === "SIGNED_OUT" || !session?.user) {
        if (authUserIdRef.current !== null) setReady(false);
        void loadDemo();
      } else if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        if (authUserIdRef.current === session.user.id && event === "SIGNED_IN") return;
        if (authUserIdRef.current !== session.user.id) setReady(false);
        const admin = session.user.app_metadata?.role === "admin";
        void loadSupabaseState(
          session.user.id,
          session.user.email ?? null,
          (session.user.user_metadata?.name as string | undefined) ?? null,
          admin
        );
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase, loadSupabaseState]);

  // Persist to localStorage ONLY in demo mode after initial hydration
  useEffect(() => {
    if (!ready || authUserId !== null) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // localStorage full or unavailable
    }
  }, [state, ready, authUserId]);

  const combinedAuthored = useMemo(
    () => [...communityAuthored, ...(state.authored ?? [])],
    [communityAuthored, state.authored]
  );

  const lessons = useMemo(
    () => [...seedLessons, ...combinedAuthored.map((a) => a.lesson)],
    [combinedAuthored]
  );
  const scenarios = useMemo(
    () => ({ ...seedScenarios, ...Object.fromEntries(combinedAuthored.map((a) => [a.lesson.id, a.scenario])) }),
    [combinedAuthored]
  );

  const track = useCallback(
    (type: AnalyticsEventType, data?: { lessonId?: string; choiceId?: string }) => {
      setState((prev) => withEvent(prev, { type, ...data }));
      const uid = authUserIdRef.current;
      if (uid && supabase) {
        void persist(
          "track.analytics_events",
          supabase.from("analytics_events").insert({
            user_id: uid,
            type,
            lesson_id: data?.lessonId ?? null,
            choice_id: data?.choiceId ?? null,
          })
        );
      }
    },
    [supabase]
  );

  const clearEvents = useCallback(() => {
    setState((prev) => ({ ...prev, events: [] }));
    const uid = authUserIdRef.current;
    if (uid && supabase) {
      void persist("clearEvents.analytics_events", supabase.from("analytics_events").delete().eq("user_id", uid));
    }
  }, [supabase]);

  const saveAuthored = useCallback(
    (item: AuthoredLesson) => {
      setState((prev) => {
        const list = prev.authored ?? [];
        const exists = list.some((a) => a.lesson.id === item.lesson.id);
        return { ...prev, authored: exists ? list.map((a) => (a.lesson.id === item.lesson.id ? item : a)) : [...list, item] };
      });
      const uid = authUserIdRef.current;
      if (uid && supabase) {
        void persist(
          "saveAuthored.authored_lessons",
          supabase.from("authored_lessons").upsert(
            {
              id: item.lesson.id,
              user_id: uid,
              published: item.lesson.published,
              lesson: item.lesson as unknown as NonNullable<Json>,
              scenario: item.scenario as unknown as NonNullable<Json>,
            },
            { onConflict: "id" }
          )
        );
      }
    },
    [supabase]
  );

  const deleteAuthored = useCallback(
    (lessonId: string) => {
      setState((prev) => ({ ...prev, authored: (prev.authored ?? []).filter((a) => a.lesson.id !== lessonId) }));
      const uid = authUserIdRef.current;
      if (uid && supabase) {
        void persist("deleteAuthored.authored_lessons", supabase.from("authored_lessons").delete().eq("id", lessonId).eq("user_id", uid));
      }
    },
    [supabase]
  );

  const updateProfile = useCallback(
    async (data: Partial<UserProfile>) => {
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...data, updatedAt: new Date().toISOString() },
      }));
      const uid = authUserIdRef.current;
      if (uid && supabase) {
        const patch: ProfileUpdate = {};
        if (data.name !== undefined) patch.name = data.name;
        if (data.age !== undefined) patch.age = data.age;
        if (data.avatar !== undefined) patch.avatar = data.avatar;
        if (data.points !== undefined) patch.points = data.points;
        if (data.streak !== undefined) patch.streak = data.streak;
        if (data.lastActiveDate !== undefined) patch.last_active_date = data.lastActiveDate;
        if (data.onboardingComplete !== undefined) patch.onboarding_complete = data.onboardingComplete;
        if (data.interests !== undefined) patch.interests = data.interests;
        if (Object.keys(patch).length > 0) {
          await persist("updateProfile.profiles", supabase.from("profiles").update(patch).eq("id", uid));
        }
      }
    },
    [supabase]
  );

  const completeLesson = useCallback(
    (lessonId: string, score: number) => {
      const current = stateRef.current;
      if (current.lessonProgress[lessonId]?.completed) return;

      const lesson = [...seedLessons, ...combinedAuthored.map((a) => a.lesson)].find((l) => l.id === lessonId);
      const pointsEarned = (lesson?.points ?? POINTS.LESSON_COMPLETE) + score;
      const newPoints = current.profile.points + pointsEarned;
      const nowIso = new Date().toISOString();
      const todayDate = nowIso.split("T")[0];

      setState((prev) => {
        if (prev.lessonProgress[lessonId]?.completed) return prev;
        return {
          ...prev,
          profile: {
            ...prev.profile,
            points: prev.profile.points + pointsEarned,
            lastActiveDate: todayDate,
            updatedAt: nowIso,
          },
          lessonProgress: {
            ...prev.lessonProgress,
            [lessonId]: {
              id: `lp-${Date.now()}`,
              userId: prev.profile.userId,
              lessonId,
              completed: true,
              score,
              completedAt: nowIso,
            },
          },
        };
      });

      const uid = authUserIdRef.current;
      if (uid && supabase) {
        void persist(
          "completeLesson.lesson_progress",
          supabase.from("lesson_progress").upsert(
            {
              user_id: uid,
              lesson_id: lessonId,
              completed: true,
              score,
              completed_at: nowIso,
            },
            { onConflict: "user_id,lesson_id" }
          )
        );
        void persist("completeLesson.profiles", supabase.from("profiles").update({ points: newPoints, last_active_date: todayDate }).eq("id", uid));
      }
    },
    [combinedAuthored, supabase]
  );

  const isLessonCompleted = useCallback(
    (lessonId: string) => state.lessonProgress[lessonId]?.completed ?? false,
    [state.lessonProgress]
  );

  const getLessonProgress = useCallback(
    (lessonId: string) => state.lessonProgress[lessonId],
    [state.lessonProgress]
  );

  const completeChallenge = useCallback(
    (lessonId: string) => {
      const current = stateRef.current;
      if (current.challengeProgress[lessonId]?.completed) return;

      const newPoints = current.profile.points + POINTS.CHALLENGE_COMPLETE;
      const nowIso = new Date().toISOString();
      const todayDate = nowIso.split("T")[0];

      setState((prev) => {
        if (prev.challengeProgress[lessonId]?.completed) return prev;
        return {
          ...withEvent(prev, { type: "challenge_done", lessonId }),
          profile: {
            ...prev.profile,
            points: prev.profile.points + POINTS.CHALLENGE_COMPLETE,
            lastActiveDate: todayDate,
            updatedAt: nowIso,
          },
          challengeProgress: {
            ...prev.challengeProgress,
            [lessonId]: {
              id: `cp-${Date.now()}`,
              userId: prev.profile.userId,
              lessonId,
              completed: true,
              completedAt: nowIso,
            },
          },
        };
      });

      const uid = authUserIdRef.current;
      if (uid && supabase) {
        void persist(
          "completeChallenge.challenge_progress",
          supabase.from("challenge_progress").upsert(
            {
              user_id: uid,
              lesson_id: lessonId,
              completed: true,
              completed_at: nowIso,
            },
            { onConflict: "user_id,lesson_id" }
          )
        );
        void persist(
          "completeChallenge.analytics_events",
          supabase.from("analytics_events").insert({
            user_id: uid,
            type: "challenge_done",
            lesson_id: lessonId,
            at: nowIso,
          })
        );
        void persist("completeChallenge.profiles", supabase.from("profiles").update({ points: newPoints, last_active_date: todayDate }).eq("id", uid));
      }
    },
    [supabase]
  );

  const isChallengeCompleted = useCallback(
    (lessonId: string) => state.challengeProgress[lessonId]?.completed ?? false,
    [state.challengeProgress]
  );

  const earnBadge = useCallback(
    (badgeId: string) => {
      if (stateRef.current.earnedBadges.some((b) => b.badgeId === badgeId)) return;
      const nowIso = new Date().toISOString();
      const badge = badges.find((b) => b.id === badgeId);

      setState((prev) => {
        if (prev.earnedBadges.some((b) => b.badgeId === badgeId)) return prev;
        return {
          ...prev,
          earnedBadges: [
            ...prev.earnedBadges,
            {
              id: `ub-${Date.now()}`,
              userId: prev.profile.userId,
              badgeId,
              earnedAt: nowIso,
              badge,
            },
          ],
        };
      });

      const uid = authUserIdRef.current;
      if (uid && supabase) {
        void persist(
          "earnBadge.user_badges",
          supabase.from("user_badges").upsert(
            {
              user_id: uid,
              badge_id: badgeId,
              earned_at: nowIso,
            },
            { onConflict: "user_id,badge_id" }
          )
        );
      }
    },
    [supabase]
  );

  const hasBadge = useCallback(
    (badgeId: string) => state.earnedBadges.some((b) => b.badgeId === badgeId),
    [state.earnedBadges]
  );

  const checkAndAwardBadges = useCallback(
    (justCompletedId?: string): string | null => {
      for (const badge of badges) {
        if (state.earnedBadges.some((b) => b.badgeId === badge.id)) continue;

        const category = categories.find((c) => c.slug === badge.categorySlug);
        if (!category) continue;

        const categoryLessons = lessons.filter((l) => l.categoryId === category.id && l.published);
        const completedCount = categoryLessons.filter(
          (l) => l.id === justCompletedId || state.lessonProgress[l.id]?.completed
        ).length;

        if (completedCount >= 2) {
          earnBadge(badge.id);
          return badge.id;
        }
      }
      return null;
    },
    [state.lessonProgress, state.earnedBadges, earnBadge, lessons]
  );

  const getCompletedLessonCount = useCallback(
    () => Object.values(state.lessonProgress).filter((p) => p.completed).length,
    [state.lessonProgress]
  );

  const getCompletedChallengeCount = useCallback(
    () => Object.values(state.challengeProgress).filter((p) => p.completed).length,
    [state.challengeProgress]
  );

  const getStreak = useCallback(() => {
    const day = (d: Date) => d.toLocaleDateString("en-CA");
    const days = new Set(
      [...Object.values(state.lessonProgress), ...Object.values(state.challengeProgress)]
        .filter((p) => p.completed && p.completedAt)
        .map((p) => day(new Date(p.completedAt!)))
    );
    const d = new Date();
    if (!days.has(day(d))) d.setDate(d.getDate() - 1);
    let n = 0;
    while (days.has(day(d))) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }, [state.lessonProgress, state.challengeProgress]);

  const getCategoryProgress = useCallback(
    (categorySlug: string) => {
      const category = categories.find((c) => c.slug === categorySlug);
      if (!category) return { completed: 0, total: 0, percentage: 0 };

      const categoryLessons = lessons.filter((l) => l.categoryId === category.id && l.published);
      const completedCount = categoryLessons.filter((l) => state.lessonProgress[l.id]?.completed).length;
      const total = categoryLessons.length;

      return {
        completed: completedCount,
        total,
        percentage: total > 0 ? Math.round((completedCount / total) * 100) : 0,
      };
    },
    [state.lessonProgress, lessons]
  );

  const syncAuth = useCallback(async () => {
    if (!supabase) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const admin = user.app_metadata?.role === "admin";
      await loadSupabaseState(
        user.id,
        user.email ?? null,
        (user.user_metadata?.name as string | undefined) ?? null,
        admin
      );
    }
  }, [supabase, loadSupabaseState]);

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthUserId(null);
    setIsAdminUser(false);
    setUserEmail(null);
    setState(loadDemoFromStorage());
  }, [supabase]);

  const resetDemo = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState((prev) => ({
      profile: DEFAULT_PROFILE,
      lessonProgress: DEFAULT_PROGRESS,
      challengeProgress: DEFAULT_CHALLENGE_PROGRESS,
      earnedBadges: DEFAULT_BADGES,
      dailyActivity: [],
      authored: prev.authored,
      events: DEFAULT_EVENTS,
    }));
  }, []);

  return (
    <DemoContext.Provider
      value={{
        isDemo: authUserId === null,
        isAdmin: authUserId === null || isAdminUser,
        userEmail,
        ready,
        state,
        updateProfile,
        signOut,
        syncAuth,
        completeLesson,
        isLessonCompleted,
        getLessonProgress,
        completeChallenge,
        isChallengeCompleted,
        earnBadge,
        hasBadge,
        checkAndAwardBadges,
        getCompletedLessonCount,
        getCompletedChallengeCount,
        getStreak,
        getCategoryProgress,
        lessons,
        scenarios,
        saveAuthored,
        track,
        clearEvents,
        deleteAuthored,
        categories,
        badges,
        resetDemo,
      }}
    >
      {children}
    </DemoContext.Provider>
  );
}

// ============================================================
// Hook
// ============================================================

export function useDemo() {
  const context = useContext(DemoContext);
  if (!context) {
    throw new Error("useDemo must be used within a DemoProvider");
  }
  return context;
}
