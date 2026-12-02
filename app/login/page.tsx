"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useDemo } from "@/lib/demo-context";
import { createClient } from "@/lib/supabase/client";
import { sounds } from "@/lib/audio";

const field = "mt-2 w-full rounded-2xl border-2 border-line bg-paper px-4 py-3 text-lg focus:border-primary focus:outline-none";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isDemo, ready, state, updateProfile, signOut, syncAuth } = useDemo();
  const supabase = useMemo(() => createClient(), []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [error, setError] = useState<string | null>(
    searchParams.get("error") === "auth_callback" ? "That sign-in link expired or couldn't be verified. Please try logging in again." : null
  );
  const [busy, setBusy] = useState(false);

  const tryDemo = async () => {
    sounds.playClick();
    setBusy(true);
    await signOut();
    router.push("/learn");
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    sounds.playClick();
    setError(null);
    if (!supabase || !email.trim()) {
      setError("Enter your email address first.");
      return;
    }
    setBusy(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setBusy(false);
    if (resetError) {
      setError(resetError.message);
      return;
    }
    setResetSent(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    sounds.playClick();
    setError(null);
    setBusy(true);

    if (!supabase) {
      const local = email.split("@")[0]?.trim();
      if (local) updateProfile({ name: local.charAt(0).toUpperCase() + local.slice(1) });
      router.push("/learn");
      return;
    }

    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setBusy(false);
      return;
    }

    if (data.user) {
      await syncAuth();
      const { data: profile } = await supabase
        .from("profiles")
        .select("onboarding_complete")
        .eq("id", data.user.id)
        .maybeSingle();
      router.refresh();
      router.push(profile && !profile.onboarding_complete ? "/onboarding" : "/learn");
      return;
    }

    router.push("/learn");
  };

  return (
    <div className="flex min-h-screen flex-col items-center px-4 py-12 sm:py-20">
      <Link href="/" className="flex items-center gap-2.5">
        <Image src="/logo.png" alt="" width={44} height={44} />
        <span className="font-display text-2xl font-semibold">Tattva</span>
      </Link>

      {resetMode ? (
        <form className="mt-10 w-full max-w-md rounded-3xl bg-surface p-6 shadow-card sm:p-9" onSubmit={handleReset}>
          <h1 className="text-3xl font-semibold">Reset password</h1>
          <p className="mt-2 text-text-secondary">
            {resetSent
              ? `We sent a reset link to ${email.trim()}. Open it to choose a new password.`
              : "Enter your account email and we'll send you a reset link."}
          </p>

          {error && (
            <p role="alert" className="mt-5 rounded-2xl bg-accent-red-light px-4 py-3 text-sm font-semibold text-accent-red">
              {error}
            </p>
          )}

          {!resetSent && (
            <>
              <label htmlFor="reset-email" className="mt-7 block font-semibold">
                Email
              </label>
              <input
                id="reset-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={field}
              />
              <button
                type="submit"
                disabled={busy}
                className="mt-8 w-full rounded-2xl bg-primary px-6 py-3.5 text-lg font-semibold text-text-inverse transition-colors hover:bg-primary-dark disabled:opacity-50"
              >
                {busy ? "Sending…" : "Send reset link"}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              setResetMode(false);
              setResetSent(false);
              setError(null);
            }}
            className="mt-6 block w-full text-center font-semibold text-primary underline underline-offset-4"
          >
            Back to log in
          </button>
        </form>
      ) : (
        <form className="mt-10 w-full max-w-md rounded-3xl bg-surface p-6 shadow-card sm:p-9" onSubmit={handleSubmit}>
          <h1 className="text-3xl font-semibold">Welcome back</h1>
          <p className="mt-2 text-text-secondary">Pick up where you left off.</p>

          {ready && !isDemo && (
            <div className="mt-5 rounded-2xl bg-civic-tint px-4 py-3 text-sm">
              <p className="font-semibold text-civic">You&apos;re signed in as {state.profile.name}.</p>
              <Link
                href={state.profile.onboardingComplete ? "/learn" : "/onboarding"}
                className="mt-1 inline-block font-bold text-primary underline underline-offset-4"
              >
                Continue to lessons
              </Link>
            </div>
          )}

          {error && (
            <p role="alert" className="mt-5 rounded-2xl bg-accent-red-light px-4 py-3 text-sm font-semibold text-accent-red">
              {error}
            </p>
          )}

          <label htmlFor="email" className="mt-7 block font-semibold">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={field}
          />

          <div className="mt-5 flex items-baseline justify-between">
            <label htmlFor="password" className="block font-semibold">
              Password
            </label>
            {supabase && (
              <button
                type="button"
                onClick={() => {
                  setResetMode(true);
                  setError(null);
                }}
                className="text-sm font-semibold text-primary underline underline-offset-4"
              >
                Forgot password?
              </button>
            )}
          </div>
          <input
            id="password"
            type="password"
            required={Boolean(supabase)}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={field}
          />

          <button
            type="submit"
            disabled={busy}
            className="mt-8 w-full rounded-2xl bg-primary px-6 py-3.5 text-lg font-semibold text-text-inverse transition-colors hover:bg-primary-dark disabled:opacity-50"
          >
            {busy ? "Opening…" : "Log in"}
          </button>

          <p className="mt-6 text-center text-text-secondary">
            Just looking?{" "}
            <button type="button" onClick={tryDemo} disabled={busy} className="font-semibold text-primary underline underline-offset-4">
              Try the demo as Aarav
            </button>
          </p>
        </form>
      )}

      <p className="mt-8 text-text-secondary">
        New here?{" "}
        <Link href="/signup" className="font-semibold text-primary underline underline-offset-4">
          Make an account
        </Link>
      </p>
      {!supabase && (
        <p className="mt-3 max-w-sm text-center text-sm text-text-tertiary">This is a demo. Nothing you type leaves this browser.</p>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-text-secondary">Loading…</div>}>
      <LoginForm />
    </Suspense>
  );
}
