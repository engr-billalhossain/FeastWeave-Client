import { AccountEntry } from "@/components/public/account-entry";
import type { AuthQuery } from "@/lib/auth";

export const metadata = { title: "Login | FeastWeave", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<AuthQuery> }) {
  return <AccountEntry query={await searchParams} />;
}
