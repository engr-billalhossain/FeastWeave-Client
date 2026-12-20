import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  CreditCard,
  Heart,
  LayoutDashboard,
  MessageCircle,
  PackageSearch,
  Star,
  Store,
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
      label: "Saved packages",
      href: `${dashboardPaths.Customer}/favorites`,
      icon: Heart,
      description: "Keep the catering options you love close by.",
      emptyTitle: "Save a menu for later",
      emptyDescription: "Keep your favorite catering options easy to find in one place.",
    },
    {
      section: "messages",
      label: "Messages",
      href: `${dashboardPaths.Customer}/messages`,
      icon: MessageCircle,
      description: "Follow booking decisions, service updates and payment receipts.",
      emptyTitle: "Your messages appear here",
      emptyDescription: "Your booking and payment updates will appear here.",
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
      section: "events",
      label: "Confirmed events",
      href: dashboardPaths.Manager + "/events",
      icon: CalendarDays,
      description: "Manage preparation and delivery.",
      emptyTitle: "",
      emptyDescription: "",
    },
    {
      section: "messages",
      label: "Messages",
      href: dashboardPaths.Manager + "/messages",
      icon: MessageCircle,
      description: "New requests, cancellations and verified payments.",
      emptyTitle: "No messages yet",
      emptyDescription: "Booking and payment updates will appear here.",
    },
    {
      section: "calendar",
      label: "Calendar",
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
      section: "profile",
      label: "Profile",
      href: `${dashboardPaths.Manager}/profile`,
      icon: UserRound,
      description: "Manage your personal details and catering business information.",
      emptyTitle: "Your manager profile",
      emptyDescription: "Keep your contact details and business information current.",
    },
    {
      section: "reviews",
      label: "Reviews",
      href: `${dashboardPaths.Manager}/reviews`,
      icon: Star,
      description: "Follow guest feedback in one place.",
      emptyTitle: "Guest feedback",
      emptyDescription: "Approved reviews from completed, paid events will appear here.",
    },
    {
      section: "team",
      label: "Business access",
      href: `${dashboardPaths.Manager}/team`,
      icon: Users,
      description:
        "Check which manager is assigned to this business and review its publishing access.",
      emptyTitle: "Team tools are ready",
      emptyDescription: "Team members and access details will appear here.",
    },
  ],
  Admin: [
    overview("Admin"),
    {
      section: "reviews",
      label: "Reviews",
      href: dashboardPaths.Admin + "/reviews",
      icon: Star,
      description: "Moderate feedback that customers have agreed to share.",
      emptyTitle: "No reviews to moderate",
      emptyDescription: "Feedback with permission to publish will appear here.",
    },
    {
      section: "analytics",
      label: "Analytics",
      href: `${dashboardPaths.Admin}/analytics`,
      icon: BarChart3,
      description: "Compare platform bookings, verified payments and refunds.",
      emptyTitle: "",
      emptyDescription: "",
    },
    {
      section: "managers",
      label: "Catering managers",
      href: `${dashboardPaths.Admin}/managers`,
      icon: Store,
      description: "Authorize catering businesses and manage manager access.",
      emptyTitle: "",
      emptyDescription: "",
    },
    {
      section: "customers",
      label: "Customers",
      href: `${dashboardPaths.Admin}/customers`,
      icon: Users,
      description: "Search customer accounts and manage platform roles.",
      emptyTitle: "",
      emptyDescription: "",
    },
    {
      section: "packages",
      label: "Packages",
      href: `${dashboardPaths.Admin}/packages`,
      icon: Utensils,
      description: "Review catering packages and moderate public visibility.",
      emptyTitle: "",
      emptyDescription: "",
    },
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
      section: "bookings",
      label: "Bookings",
      href: `${dashboardPaths.Admin}/bookings`,
      icon: ClipboardList,
      description: "Review platform bookings and handle reported issues.",
      emptyTitle: "",
      emptyDescription: "",
    },
    {
      section: "transactions",
      label: "Transactions",
      href: `${dashboardPaths.Admin}/transactions`,
      icon: CreditCard,
      description: "Monitor provider-reported payment attempts and verified settlements.",
      emptyTitle: "",
      emptyDescription: "",
    },
  ],
};

export function dashboardNavigation(role: Role) {
  return navigation[role];
}

export function dashboardSection(role: Role, section: string) {
  return navigation[role].find((item) => item.section === section && section !== "overview");
}
