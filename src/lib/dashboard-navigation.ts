import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  CreditCard,
  Heart,
  LayoutDashboard,
  MessageCircle,
  PackageSearch,
  Settings,
  Star,
  Tags,
  UserRound,
  Users,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { dashboardPaths, type Role } from "./navigation-session";

export type DashboardNavigationItem = {
  section: string;
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
};

const overview = (role: Role): DashboardNavigationItem => ({
  section: "overview",
  label: "Overview",
  href: dashboardPaths[role],
  icon: LayoutDashboard,
  description: "A clear view of your FeastWeave workspace.",
  emptyTitle: "",
  emptyDescription: "",
});

const navigation: Record<Role, readonly DashboardNavigationItem[]> = {
  Customer: [
    overview("Customer"),
    {
      section: "bookings",
      label: "My bookings",
      href: `${dashboardPaths.Customer}/bookings`,
      icon: ClipboardList,
      description: "Review your event plans and booking details.",
      emptyTitle: "Your bookings will appear here",
      emptyDescription: "When you book a catering package, you can follow its details here.",
    },
    {
      section: "packages",
      label: "Explore packages",
      href: `${dashboardPaths.Customer}/packages`,
      icon: PackageSearch,
      description: "Find a menu for your next gathering.",
      emptyTitle: "",
      emptyDescription: "",
    },
    {
      section: "payments",
      label: "Payment history",
      href: `${dashboardPaths.Customer}/payments`,
      icon: CreditCard,
      description: "Review your payment attempts and outstanding balances.",
      emptyTitle: "No payment activity yet",
      emptyDescription:
        "Payment attempts and completed bookings awaiting payment will appear here.",
    },
    {
      section: "favorites",
      label: "Saved caterers",
      href: `${dashboardPaths.Customer}/favorites`,
      icon: Heart,
      description: "Keep the catering options you love close by.",
      emptyTitle: "Saved caterers",
      emptyDescription: "Keep your favorite catering options easy to find in one place.",
    },
    {
      section: "messages",
      label: "Messages",
      href: `${dashboardPaths.Customer}/messages`,
      icon: MessageCircle,
      description: "Keep conversations about your events in one place.",
      emptyTitle: "Your messages appear here",
      emptyDescription: "Keep conversations about your bookings in one convenient place.",
    },
    {
      section: "profile",
      label: "Profile",
      href: `${dashboardPaths.Customer}/profile`,
      icon: UserRound,
      description: "Your account details and preferences.",
      emptyTitle: "Your profile",
      emptyDescription: "Keep your contact details current for event updates.",
    },
  ],
  Manager: [
    overview("Manager"),
    {
      section: "bookings",
      label: "Booking requests",
      href: `${dashboardPaths.Manager}/bookings`,
      icon: ClipboardList,
      description: "Review customer requests and manage your assigned bookings.",
      emptyTitle: "Your booking workspace",
      emptyDescription: "Recent requests and event updates will be organized here.",
    },
    {
      section: "packages",
      label: "Packages",
      href: `${dashboardPaths.Manager}/packages`,
      icon: Utensils,
      description: "Create and maintain your catering packages and included menus.",
      emptyTitle: "Your packages will appear here",
      emptyDescription: "Create an offer and its menu together, then manage availability here.",
    },
    {
      section: "calendar",
      label: "Confirmed events",
      href: `${dashboardPaths.Manager}/calendar`,
      icon: CalendarDays,
      description: "Follow accepted events through preparation, service and completion.",
      emptyTitle: "No confirmed events yet",
      emptyDescription: "Accepted customer requests will appear here as scheduled events.",
    },
    {
      section: "payments",
      label: "Payment history",
      href: `${dashboardPaths.Manager}/payments`,
      icon: CreditCard,
      description: "Review verified payments and outstanding completed balances.",
      emptyTitle: "No payment activity yet",
      emptyDescription: "Payment attempts and completed balances will appear here.",
    },
    {
      section: "reviews",
      label: "Reviews",
      href: `${dashboardPaths.Manager}/reviews`,
      icon: Star,
      description: "Follow guest feedback in one place.",
      emptyTitle: "Guest feedback",
      emptyDescription: "Review feedback and responses together in this workspace.",
    },
    {
      section: "team",
      label: "Team",
      href: `${dashboardPaths.Manager}/team`,
      icon: Users,
      description: "Your team workspace and members.",
      emptyTitle: "Team tools are ready",
      emptyDescription: "Team members and access details will appear here.",
    },
  ],
  Admin: [
    overview("Admin"),
    {
      section: "categories",
      label: "Categories",
      href: `${dashboardPaths.Admin}/categories`,
      icon: Tags,
      description: "Organize the catering categories guests browse.",
      emptyTitle: "",
      emptyDescription: "",
    },
    {
      section: "users",
      label: "Users",
      href: `${dashboardPaths.Admin}/users`,
      icon: Users,
      description: "Review and manage FeastWeave accounts.",
      emptyTitle: "User management",
      emptyDescription: "Account management tools will appear in this workspace.",
    },
    {
      section: "analytics",
      label: "Analytics",
      href: `${dashboardPaths.Admin}/analytics`,
      icon: BarChart3,
      description: "A considered view of platform activity.",
      emptyTitle: "Analytics will appear here",
      emptyDescription: "Platform insights will be available as activity is collected.",
    },
    {
      section: "settings",
      label: "Settings",
      href: `${dashboardPaths.Admin}/settings`,
      icon: Settings,
      description: "Platform settings and preferences.",
      emptyTitle: "Platform settings",
      emptyDescription: "Configuration options will be available in this workspace.",
    },
  ],
};

export function dashboardNavigation(role: Role) {
  return navigation[role];
}

export function dashboardSection(role: Role, section: string) {
  return navigation[role].find((item) => item.section === section && section !== "overview");
}
