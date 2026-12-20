import { ForgotPasswordForm } from "@/components/auth/password-recovery";
import { AccountCard } from "@/components/public/account-entry";

export const metadata = { title: "Forgot password | FeastWeave", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <AccountCard>
      <ForgotPasswordForm />
    </AccountCard>
  );
}
