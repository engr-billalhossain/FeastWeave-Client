import { ResetPasswordForm } from "@/components/auth/password-recovery";
import { AccountCard } from "@/components/public/account-entry";

export const metadata = {
  title: "Reset password | FeastWeave",
  robots: { index: false },
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return (
    <AccountCard>
      <ResetPasswordForm />
    </AccountCard>
  );
}
