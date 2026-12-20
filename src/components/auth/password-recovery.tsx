"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  CircleCheck,
  KeyRound,
  MailCheck,
  MailQuestion,
  Link2Off,
  type LucideIcon,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { forgotPasswordSchema, resetPasswordSchema } from "@/lib/auth";
import { authClient, useViewer } from "@/lib/auth-client";
import { PasswordInput } from "./password-input";

function RecoveryPanel({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="flex h-full flex-col justify-center">
      <div className="mb-5 grid size-14 place-items-center rounded-full bg-secondary text-forest">
        <Icon className="size-6" aria-hidden="true" />
      </div>
      <div aria-live="polite">
        <h1 className="editorial text-[clamp(1.85rem,4vw,2.65rem)] font-semibold">{title}</h1>
        <p className="mt-3 text-sm leading-relaxed wrap-anywhere text-muted-foreground">
          {description}
        </p>
      </div>
      {children}
      <Button asChild variant={children ? "ghost" : "default"} className="mt-5 w-full rounded-full">
        <Link href="/login">
          <ArrowLeft aria-hidden="true" /> Back to sign in
        </Link>
      </Button>
    </section>
  );
}

function recoveryError(error?: { status?: number; code?: string }) {
  if (error?.code === "RESET_RATE_LIMITED")
    return "Too many requests. Wait 15 minutes and try again.";
  if (error?.status === 429) return "Please wait a minute before trying again.";
  if (error?.status === 503)
    return "Password reset is temporarily unavailable. Please try again later.";
  return "Couldn’t complete your request. Check your connection and try again.";
}

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState("");
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
  });
  const submit = handleSubmit(async ({ email }) => {
    try {
      const { error } = await authClient.requestPasswordReset({ email });
      if (error) return setError("root", { message: recoveryError(error) });
      setSentTo(email);
    } catch {
      setError("root", { message: recoveryError() });
    }
  });
  if (sentTo) {
    return (
      <RecoveryPanel
        icon={MailCheck}
        title="Check your inbox"
        description={
          <>
            If an account exists for <strong>{sentTo}</strong>, you’ll receive a link that expires
            in 30 minutes. Check your spam folder, too.
          </>
        }
      >
        <Button variant="outline" className="mt-6 rounded-full" onClick={() => setSentTo("")}>
          Try again or change email
        </Button>
      </RecoveryPanel>
    );
  }
  return (
    <RecoveryPanel
      icon={MailQuestion}
      title="Forgot your password?"
      description="Enter the email you use for FeastWeave and we’ll send you a link to reset your password."
    >
      <form
        method="post"
        className="mt-6 grid gap-5"
        onSubmit={submit}
        aria-busy={isSubmitting}
        noValidate
      >
        <Field label="Email address" error={errors.email?.message}>
          <Input
            {...register("email")}
            required
            type="email"
            autoComplete="email"
            className="min-h-12"
            maxLength={254}
            placeholder="you@example.com"
            readOnly={isSubmitting}
          />
        </Field>
        {errors.root && (
          <p role="alert" className="text-sm text-destructive">
            {errors.root.message}
          </p>
        )}
        <Button type="submit" loading={isSubmitting} className="min-h-12 rounded-full">
          {isSubmitting ? "Sending link…" : "Send reset link"}
        </Button>
      </form>
    </RecoveryPanel>
  );
}

function watchLink(update: () => void) {
  window.addEventListener("hashchange", update);
  return () => window.removeEventListener("hashchange", update);
}

function readToken() {
  const tokens = new URLSearchParams(window.location.hash.slice(1)).getAll("token");
  return tokens.length === 1 && /^[a-zA-Z0-9_-]{16,128}$/.test(tokens[0]!) ? tokens[0]! : "";
}

export function ResetPasswordForm() {
  // Fragments are only available after hydration. Never pass the token through the server page.
  const token = useSyncExternalStore(watchLink, readToken, () => null);
  const [invalid, setInvalid] = useState<string>();
  const [done, setDone] = useState(false);
  const { refetch } = useViewer();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
  });
  const submit = handleSubmit(async ({ password }) => {
    if (!token) return;
    try {
      const { error } = await authClient.resetPassword({ token, newPassword: password });
      if (error?.code === "INVALID_TOKEN") return setInvalid(token);
      if (error) return setError("root", { message: recoveryError(error) });
      window.history.replaceState(window.history.state, "", window.location.pathname);
      setDone(true);
      void refetch();
    } catch {
      setError("root", { message: recoveryError() });
    }
  });
  if (done) {
    return (
      <RecoveryPanel
        icon={CircleCheck}
        title="Password updated"
        description="You’ve been signed out on all devices. Sign in again with your new password."
      />
    );
  }
  if (token === null) return <p role="status">Opening your reset link…</p>;
  if (!token || invalid === token) {
    return (
      <RecoveryPanel
        icon={Link2Off}
        title="This link isn’t valid"
        description="The link may be incomplete, expired or already used. Request a new one to reset your password."
      >
        <Button asChild className="mt-6 min-h-12 rounded-full">
          <Link href="/forgot-password">Request a new link</Link>
        </Button>
      </RecoveryPanel>
    );
  }
  return (
    <RecoveryPanel
      icon={KeyRound}
      title="Choose a new password"
      description="Use 8 to 128 characters. Choose a password you don’t use elsewhere."
    >
      <form
        method="post"
        className="mt-6 grid gap-4"
        onSubmit={submit}
        aria-busy={isSubmitting}
        noValidate
      >
        <Field label="New password" error={errors.password?.message}>
          <PasswordInput
            {...register("password")}
            required
            autoComplete="new-password"
            placeholder="At least 8 characters"
            readOnly={isSubmitting}
          />
        </Field>
        <Field label="Confirm password" error={errors.confirmPassword?.message}>
          <PasswordInput
            {...register("confirmPassword")}
            required
            autoComplete="new-password"
            placeholder="Repeat your new password"
            readOnly={isSubmitting}
          />
        </Field>
        {errors.root && (
          <p role="alert" className="text-sm text-destructive">
            {errors.root.message}
          </p>
        )}
        <Button type="submit" className="mt-1 min-h-12 rounded-full" loading={isSubmitting}>
          {isSubmitting ? "Updating password…" : "Update password"}
        </Button>
      </form>
    </RecoveryPanel>
  );
}
