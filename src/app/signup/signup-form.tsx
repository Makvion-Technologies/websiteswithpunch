"use client";

import Link from "next/link";
import { FormEvent, useRef, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import type { BillingInterval } from "@/lib/billing-interval";
import { choiceQuery, hasTrial, type PlanChoice } from "@/lib/plan-choice";
import { PASSWORD_MAX } from "@/lib/password-rules";
import { AuthNotice } from "@/components/auth/AuthShell";
import {
  PasswordField,
  PasswordHint,
  SubmitButton,
  TextField,
  authLink,
  emailError,
  newPasswordErrors,
} from "@/components/auth/fields";
import { track } from "@/lib/analytics/track";
import { SignupConsent, SignupHeader, signupButtonLabel } from "./signup-header";

type Errors = { name?: string; email?: string; password?: string; confirm?: string; form?: string };

export function SignupForm({
  initialChoice = { id: "starter", blocks: 0 },
  initialInterval = "month",
  canceled = false,
  site = null,
  from: fromTool = null,
}: {
  initialChoice?: PlanChoice;
  initialInterval?: BillingInterval;
  canceled?: boolean;
  /** A checked site carried from a tool (?site=): kept through verification and checkout, then added. */
  site?: string | null;
  /** Tool origin (`from=ssl` etc), carried through verify and checkout. */
  from?: string | null;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [interval, setBilling] = useState<BillingInterval>(initialInterval);
  const [choice, setChoice] = useState<PlanChoice>(initialChoice);
  // Spam checks (see lib/spam.ts): a hidden honeypot and how long the form was open.
  const [website, setWebsite] = useState("");
  const openedAt = useRef(Date.now());

  const trial = hasTrial(choice);

  /** Server errors: a duplicate email (409) is shown on the email field, the rest above the form. */
  function serverError(status: number, message: string) {
    setErrors(status === 409 ? { email: message } : { form: message });
    setLoading(false);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: Errors = {
      name: name.trim() ? undefined : "Enter your name.",
      email: emailError(email),
      ...newPasswordErrors(password, confirm),
    };
    setErrors(next);
    if (next.name || next.email || next.password || next.confirm) return;

    setLoading(true);
    const cleanEmail = email.trim();
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email: cleanEmail, password, website, elapsedMs: Date.now() - openedAt.current }),
      });
      const data = await res.json();
      if (!res.ok) return serverError(res.status, data.error || "Signup failed");
      const login = await signIn("credentials", {
        email: cleanEmail.toLowerCase(),
        password,
        redirect: false,
      });
      if (login?.error) {
        router.push("/login");
        return;
      }
      // Next: the emailed code, then checkout for the chosen plan, so every paying account has a
      // confirmed address. Full load so no signed-out router-cache entry is reused.
      track("signup_complete", { plan: choice.id, from_check: site ? "yes" : "no" });
      const next = new URLSearchParams(choiceQuery(choice, interval));
      if (site) next.set("site", site);
      if (fromTool) next.set("from", fromTool);
      window.location.replace(`/verify-email?${next.toString()}`);
    } catch {
      setErrors({ form: "Network error. Check your connection and try again." });
      setLoading(false);
    }
  }

  const buttonLabel = loading ? "Creating account…" : signupButtonLabel(choice, interval);

  return (
    <div className="flex flex-col">
      <SignupHeader
        choice={choice}
        onChoice={setChoice}
        interval={interval}
        onInterval={setBilling}
        loading={loading}
        canceled={canceled}
      />
      <form onSubmit={onSubmit} noValidate className="relative mt-8 space-y-5">
        {errors.form && (
          <AuthNotice tone="error" className="">
            {errors.form}
          </AuthNotice>
        )}
        <TextField
          id="name"
          label="Name"
          autoComplete="name"
          placeholder="Alex Morgan"
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          disabled={loading}
        />
        <TextField
          id="email"
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          disabled={loading}
        />
        <PasswordField
          id="password"
          label="Password"
          autoComplete="new-password"
          placeholder="Create a password"
          maxLength={PASSWORD_MAX}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          hint={<PasswordHint password={password} />}
          disabled={loading}
        />
        <PasswordField
          id="confirm-password"
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          maxLength={PASSWORD_MAX}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
          disabled={loading}
        />
        <div aria-hidden className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
          <label htmlFor="website">Website</label>
          <input id="website" name="website" tabIndex={-1} autoComplete="off" value={website}
            onChange={(e) => setWebsite(e.target.value)} />
        </div>
        <SubmitButton loading={loading}>{buttonLabel}</SubmitButton>
        <p className="text-center text-xs text-muted">
          We&apos;ll email you a 6-digit code first, then take you to {trial ? "add a card" : "payment"}.
        </p>
        <SignupConsent trial={trial} />
      </form>
      <p className="mt-6 text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className={authLink}>
          Log in
        </Link>
        {" · "}
        <Link href="/pricing" className={authLink}>
          Compare plans
        </Link>
      </p>
    </div>
  );
}
