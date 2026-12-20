import { ConfirmEmail } from "@/components/auth/email-settings";
import { AccountCard } from "@/components/public/account-entry";
export const metadata = {
  title: "Verify email | FeastWeave",
  robots: { index: false },
  referrer: "no-referrer",
};
export default function VerifyEmailPage() {
  return (
    <AccountCard>
      <ConfirmEmail />
    </AccountCard>
  );
}
