import { SignInForm } from "./SignInForm";
import { supabaseConfig } from "@/lib/supabase/config";

export const metadata = { title: "Sign in" };

export default function SignIn() {
  const configured = !!supabaseConfig();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[420px] flex-col justify-center px-5">
      <p className="mb-2 font-display text-[1.35rem] font-semibold">Uprooters Club</p>
      <h1 className="mb-6 text-[1.9rem] font-semibold">Sign in</h1>
      {configured ? (
        <SignInForm />
      ) : (
        <p className="rounded-card border border-line bg-surface p-4 text-ink-muted">
          Accounts switch on once Supabase is connected (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY).
        </p>
      )}
    </main>
  );
}
