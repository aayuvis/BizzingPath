"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";

/** Email magic link: no password to remember, nothing but an email address collected. */
export function SignInForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const sb = supabaseBrowser();
        if (!sb) return setState("error");
        setState("sending");
        const { error } = await sb.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        setState(error ? "error" : "sent");
      }}
    >
      <label htmlFor="email" className="font-medium">
        Work or personal email
      </label>
      <input
        id="email"
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="rounded-card border border-line bg-surface px-4 py-3"
      />
      <button
        type="submit"
        disabled={state === "sending"}
        className="mt-2 rounded-card bg-accent px-4 py-3 font-semibold text-accent-ink disabled:opacity-60"
      >
        {state === "sending" ? "Sending…" : "Email me a sign-in link"}
      </button>
      <p role="status" className="min-h-6 text-ink-muted">
        {state === "sent" && "Check your inbox for the link."}
        {state === "error" && "That didn’t go through. Try again in a moment."}
      </p>
    </form>
  );
}
