"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useViewer } from "@/lib/auth-client";

async function requestEmail(path: string, data: Record<string, string>) {
  let result: Response;
  try {
    result = await fetch("/api/auth/" + path, {
      method: "POST",
      credentials: "same-origin",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error("Couldn’t reach the account service. Please try again.");
  }
  if (!result.ok) {
    if (result.status === 429) throw new Error("Please wait before requesting another email.");
    if (result.status === 503)
      throw new Error("Email verification is currently unavailable. Contact support for help.");
    if (result.status === 401) throw new Error("Please sign in again.");
    throw new Error(
      path === "confirm-email"
        ? "This link is invalid or expired. Request a new one from your profile."
        : "Check your account and email address, then try again.",
    );
  }
}

export function EmailSettings() {
  const { viewer } = useViewer();
  const verified = viewer?.user.emailVerified;
  const request = useMutation({
    mutationFn: (fields: FormData) =>
      verified
        ? requestEmail("change-email", { newEmail: String(fields.get("newEmail")).trim() })
        : requestEmail("send-verification-email", { email: viewer?.user.email ?? "" }),
  });
  if (!viewer) return null;
  return (
    <section className="my-5 max-w-3xl space-y-3 rounded-2xl border bg-white p-5 sm:p-6">
      <h2 className="font-heading font-semibold text-forest">Sign-in email</h2>
      <p className="text-sm text-muted-foreground">
        {verified
          ? "To change your address, first approve the request in your current inbox. Then verify the new address."
          : "Confirm you own this address to enable email changes."}
      </p>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          request.mutate(new FormData(event.currentTarget));
        }}
      >
        {verified && (
          <label className="min-w-0 flex-1 space-y-2 text-sm font-medium">
            New email address
            <Input type="email" name="newEmail" maxLength={254} required autoComplete="email" />
          </label>
        )}
        <Button variant="outline" type="submit" loading={request.isPending}>
          {verified ? "Request email change" : "Send verification email"}
        </Button>
      </form>
      {request.isError && (
        <div role="alert" className="text-sm text-rose-800">
          {request.error.message}
        </div>
      )}
      {request.isSuccess && (
        <p role="status" className="text-sm text-forest">
          Check your current inbox for a verification link. It expires in 30 minutes.
        </p>
      )}
    </section>
  );
}

export function ConfirmEmail() {
  const { refetch } = useViewer();
  const verification = useMutation({
    mutationFn: async () => {
      const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
      if (!token) throw new Error("This link is incomplete. Request a new link from your profile.");
      await requestEmail("confirm-email", { token });
      window.history.replaceState(null, "", "/verify-email");
      void refetch();
    },
  });
  return (
    <div className="space-y-5">
      <h1 className="editorial text-4xl">Verify your email</h1>
      {verification.isSuccess ? (
        <>
          <p role="status">
            Email confirmed. If you requested a change, check the new inbox for the final link.
          </p>
          <Button asChild>
            <Link href="/dashboard">Go to dashboard</Link>
          </Button>
        </>
      ) : (
        <>
          <p>Continue if you requested this verification or email change.</p>
          <Button loading={verification.isPending} onClick={() => verification.mutate()}>
            Confirm my email
          </Button>
          {verification.isError && (
            <div role="alert" className="text-sm text-rose-800">
              {verification.error.message}
            </div>
          )}
        </>
      )}
      <Link className="block text-sm underline" href="/contact">
        Contact support
      </Link>
    </div>
  );
}
