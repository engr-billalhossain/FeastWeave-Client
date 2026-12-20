import Image from "next/image";
import type { ReactNode } from "react";
import supper from "@/assets/garden-supper.webp";
import { AuthForm } from "@/components/auth/auth-form";
import { Card } from "@/components/ui/card";
import { Reveal } from "@/components/ui/motion";
import { safeReturnPath, type AuthQuery } from "@/lib/auth";

export function AccountCard({ children }: { children: ReactNode }) {
  return (
    <div className="public-container flex flex-1 items-center justify-center py-6 sm:py-10 lg:py-12">
      <Card className="grid w-full max-w-xl overflow-hidden rounded-[1.5rem] lg:max-w-[67rem] lg:grid-cols-[0.9fr_1.1fr]">
        <div className="relative hidden min-h-[35rem] bg-forest lg:block">
          <Image
            src={supper}
            alt=""
            fill
            sizes="(min-width: 1168px) 482px, 42vw"
            loading="eager"
            className="object-cover"
          />
          <div className="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-forest-deep/95 via-transparent to-transparent px-10 pb-12">
            <span className="mb-5 h-px w-12 bg-champagne" />
            <p className="editorial text-[clamp(2.3rem,3.5vw,3.25rem)] text-ivory">
              Great Food.
              <br />
              <em className="font-normal text-champagne">Seamless Events.</em>
            </p>
          </div>
        </div>
        <Reveal className="min-w-0 px-5 py-8 sm:px-12 sm:py-10 lg:px-14 xl:px-16">
          {children}
        </Reveal>
      </Card>
    </div>
  );
}

export function AccountEntry({
  register = false,
  query,
}: {
  register?: boolean;
  query: AuthQuery;
}) {
  return (
    <AccountCard>
      <h1 className="editorial text-[clamp(1.85rem,4vw,2.65rem)] font-semibold">
        {register ? "Create your account" : "Welcome back"}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {register
          ? "Start planning your next gathering with FeastWeave."
          : "Sign in to manage your events and bookings."}
      </p>
      <AuthForm
        mode={register ? "register" : "login"}
        returnTo={safeReturnPath(query.returnTo)}
        oauthError={typeof query.error === "string" ? query.error : undefined}
      />
    </AccountCard>
  );
}
