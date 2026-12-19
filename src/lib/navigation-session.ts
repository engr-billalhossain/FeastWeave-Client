export const dashboardPaths = {
  Customer: "/dashboard/customer",
  Manager: "/dashboard/manager",
  Admin: "/dashboard/admin",
} as const;

export type Role = keyof typeof dashboardPaths;
type Identity = {
  name: string;
  email: string;
  image?: string | null;
};

export type NavigationSession =
  | { status: "pending" }
  | { status: "guest" }
  | {
      status: "authenticated";
      user: Identity;
      role: Role;
      signOut: () => Promise<{ error: unknown }>;
    };

export const guest: NavigationSession = { status: "guest" };

// Adapt Better Auth's useSession() and the API's live profile role at the
// client boundary. Only display fields reach the header. The API owns access.
export function navigationSession(
  session: { isPending: boolean; data: { user: Identity } | null },
  role: Role | undefined,
  signOut: () => Promise<{ error: unknown }>,
): NavigationSession {
  if (session.isPending) return { status: "pending" };
  if (!session.data) return guest;
  if (!role) return { status: "pending" };
  const { name, image, email } = session.data.user;
  return { status: "authenticated", user: { name, image, email }, role, signOut };
}
