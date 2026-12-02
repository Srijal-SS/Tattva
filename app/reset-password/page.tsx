"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useDemo } from "@/lib/demo-context";
import { sounds } from "@/lib/audio";

const field = "mt-2 w-full rounded-2xl border-2 border-line bg-paper px-4 py-3 text-lg focus:border-primary focus:outline-none";

export default function ResetPasswordPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const { syncAuth } = useDemo();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    sounds.playClick();
    setError(null);

    if (password.length < 6) {
      setError("Use at least 6 characters for your new password.");
      return;
    }
    if (password !== confirm) {
      setError("Both passwords need to match.");
      return;
    }
    if (!supabase) {
      router.push("/login");
      return;
    }

    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setError(updateError.message);
      setBusy(false);
      return;
    }

    await syncAuth();
    router.refresh();
    router.push("/learn");
  };

  return (
    <div className="flex min-h-screen flex-col items-center px-4 py-12 sm:py-20">
      <Link href="/" className="flex items-center gap-2.5">
        <Image src="/logo.png" alt="" width={44} height={44} />
        <span className="font-display text-2xl font-semibold">Tattva</span>
      </Link>

      <form className="mt-10 w-full max-w-md rounded-3xl bg-surface p-6 shadow-card sm:p-9" onSubmit={handleSubmit}>
        <h1 className="text-3xl font-semibold">Set a new password</h1>
        <p className="mt-2 text-text-secondary">Choose a new password for your Tattva account.</p>

        {error && (
          <p role="alert" className="mt-5 rounded-2xl bg-accent-red-light px-4 py-3 text-sm font-semibold text-accent-red">
            {error}
          </p>
        )}

        <label htmlFor="new-password" className="mt-7 block font-semibold">
          New password
        </label>
        <input
          id="new-password"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={field}
        />

        <label htmlFor="confirm-password" className="mt-5 block font-semibold">
          Confirm password
        </label>
        <input
          id="confirm-password"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className={field}
        />

        <button
          type="submit"
          disabled={busy}
          className="mt-8 w-full rounded-2xl bg-primary px-6 py-3.5 text-lg font-semibold text-text-inverse transition-colors hover:bg-primary-dark disabled:opacity-50"
        >
          {busy ? "Saving…" : "Update password"}
        </button>
      </form>
    </div>
  );
}
