"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PhotoPicker } from "@/components/ui/photo-picker";
import { afterAuth, authError, authPath, loginSchema, registerSchema } from "@/lib/auth";
import { authClient, useViewer } from "@/lib/auth-client";
import { getCustomerProfile, updateCustomerProfile } from "@/lib/customer-dashboard";
import { dashboardAccountQuery } from "@/lib/dashboard-account";
import { uploadImage } from "@/lib/media";
import { PasswordInput } from "./password-input";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path
        fill="#4285f4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
      />
      <path
        fill="#34a853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path fill="#fbbc05" d="M5.84 14.1a6.65 6.65 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88Z" />
      <path
        fill="#ea4335"
        d="M12 5.38c1.62 0 3.06.56 4.2 1.64l3.14-3.14A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.82 6.06L5.84 9.9C6.71 7.3 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}

type Props = { mode: "login" | "register"; returnTo?: string; oauthError?: string };
type Values = { email: string; password: string; name?: string; confirmPassword?: string };

export function AuthForm({ mode, returnTo, oauthError }: Props) {
  const creating = mode === "register";
  const router = useRouter();
  const queries = useQueryClient();
  const { viewer, pending, refetching, error: sessionError, refetch } = useViewer();
  const [busy, setBusy] = useState<"email" | "google" | "photo" | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [message, setMessage] = useState(oauthError ? authError(oauthError) : null);
  const [emailAccepted, setEmailAccepted] = useState(false);
  const role = viewer?.role;
  const userId = viewer?.user.id;
  const locked = Boolean(busy || role || pending);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(creating ? registerSchema : loginSchema),
    mode: "onSubmit",
  });

  useEffect(() => {
    if (pending || refetching || !role || busy === "email" || busy === "photo") return;
    if (emailAccepted) toast.success(creating ? "Your account is ready." : "Welcome back.");
    const destination = afterAuth(returnTo, role);
    if (userId && destination.startsWith("/dashboard/")) {
      // Start /me alongside the server layout's independent cookie check.
      void queries.prefetchQuery(dashboardAccountQuery(userId, role));
    }
    router.replace(destination);
  }, [pending, refetching, role, userId, busy, emailAccepted, creating, returnTo, router, queries]);

  function fail(code?: string, status?: number) {
    const detail = authError(code, status);
    setMessage(detail);
    setBusy(null);
    toast.error(detail);
  }

  async function google() {
    if (locked) return;
    setBusy("google");
    setMessage(null);
    setEmailAccepted(false);
    const callbackURL =
      window.location.origin + authPath(creating ? "/register" : "/login", returnTo);
    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL,
        errorCallbackURL: callbackURL,
      });
      if (error) fail(error.code, error.status);
    } catch {
      fail();
    }
  }

  const submit = handleSubmit(async ({ name, email, password }) => {
    if (locked) return;
    setBusy("email");
    setMessage(null);
    setEmailAccepted(false);
    try {
      // We explicitly refresh below, after any photo update. Better Auth's
      // automatic refresh would cancel that request and start a second one.
      const options = { disableSignal: true };
      const { data, error } = creating
        ? await authClient.signUp.email({ name: name!, email, password }, options)
        : await authClient.signIn.email({ email, password, rememberMe: true }, options);
      if (error) return fail(error.code, error.status);
      if (creating && photo) {
        // Only upload once the new identity owns an authenticated profile.
        setBusy("photo");
        try {
          const profile = await getCustomerProfile();
          if (profile.user.id !== data.user.id) throw new Error("Session changed.");
          const { id } = await uploadImage(photo, "avatar");
          await updateCustomerProfile(profile.version, {
            name: profile.user.name,
            phone: profile.phone ?? "",
            address: profile.address ?? "",
            imageId: id,
          });
        } catch {
          toast.warning("Your photo couldn’t be saved. Try again from your dashboard profile.");
        }
      }
      await refetch();
      setEmailAccepted(true);
      setBusy(null);
    } catch {
      fail();
    }
  });

  // A completed request alone does not mean the browser kept the session cookie.
  const unconfirmed = emailAccepted && !pending && !role;
  const feedback =
    message ??
    (sessionError?.status === 403
      ? authError("ACCOUNT_UNAVAILABLE")
      : sessionError && sessionError.status !== 401
        ? authError("AUTH_UNAVAILABLE")
        : unconfirmed
          ? "We couldn’t confirm your session. Check that cookies are enabled and sign in again."
          : null);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="mt-6 min-h-12 w-full gap-3 border-input"
        onClick={google}
        loading={busy === "google"}
        disabled={locked}
      >
        {busy !== "google" && <GoogleMark />}
        {busy === "google" ? "Opening Google…" : "Continue with Google"}
      </Button>
      <div className="my-5 flex items-center gap-4 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        or {creating ? "register" : "sign in"} with email
      </div>
      <form
        method="post"
        onSubmit={submit}
        className="grid min-w-0 gap-4"
        aria-busy={!!busy}
        noValidate
      >
        {creating && (
          <Field label="Full name" error={errors.name?.message}>
            <Input
              {...register("name")}
              className="min-h-12"
              autoComplete="name"
              placeholder="Your full name"
              required
              maxLength={80}
            />
          </Field>
        )}
        <Field label="Email address" error={errors.email?.message}>
          <Input
            {...register("email")}
            className="min-h-12"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            maxLength={254}
          />
        </Field>
        <div className={creating ? "grid min-w-0 items-start gap-4 sm:grid-cols-2" : "min-w-0"}>
          <Field label="Password" error={errors.password?.message}>
            <PasswordInput
              {...register("password")}
              required
              autoComplete={creating ? "new-password" : "current-password"}
              placeholder={creating ? "At least 8 characters" : "Enter your password"}
            />
          </Field>
          {creating && (
            <Field label="Confirm password" error={errors.confirmPassword?.message}>
              <PasswordInput
                {...register("confirmPassword")}
                required
                autoComplete="new-password"
                placeholder="Repeat password"
              />
            </Field>
          )}
        </div>
        {creating ? (
          <PhotoPicker label="Profile photo" avatar disabled={locked} onChange={setPhoto} />
        ) : (
          <Link
            href="/forgot-password"
            className="-my-3 inline-flex min-h-11 items-center justify-self-end rounded-sm text-sm font-semibold text-forest underline-offset-4 hover:underline"
          >
            Forgot password?
          </Link>
        )}
        {feedback && (
          <p
            role="alert"
            className="rounded-lg bg-danger-surface px-4 py-3 text-sm text-destructive"
          >
            {feedback}
          </p>
        )}
        <Button
          type="submit"
          className="mt-1 min-h-12 w-full gap-3 rounded-full"
          loading={busy === "photo" || busy === "email" || pending || !!role}
          disabled={locked}
        >
          {busy === "photo"
            ? "Uploading your photo…"
            : role
              ? "Opening your account…"
              : busy === "email"
                ? creating
                  ? "Creating account…"
                  : "Signing in…"
                : pending
                  ? "Checking session…"
                  : creating
                    ? "Create account"
                    : "Sign in"}
          {!locked && <ArrowRight aria-hidden="true" />}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        {creating ? "Already have an account?" : "New to FeastWeave?"}{" "}
        <Link
          className="inline-flex min-h-11 items-center rounded-sm font-semibold text-forest underline underline-offset-4 hover:text-gold"
          href={authPath(creating ? "/login" : "/register", returnTo)}
        >
          {creating ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </>
  );
}
