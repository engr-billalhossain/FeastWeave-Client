import { AccountEntry } from "@/components/public/account-entry";

export const metadata = { title: "Register | FeastWeave", robots: { index: false } };

export default function RegisterPage() {
  return <AccountEntry register />;
}
