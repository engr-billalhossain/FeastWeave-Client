import { AccountEntry } from "@/components/public/account-entry";
import type { AuthQuery } from "@/lib/auth";

export const metadata = { title: "Register | FeastWeave", robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<AuthQuery> }) {
  return <AccountEntry query={await searchParams} register />;
}
