export const publicLinks = [
  { href: "/", label: "Home" },
  { href: "/packages", label: "Catering Services" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
] as const;

export const support = {
  email: "info.billalhossain001@gmail.com",
  phone: "+8801846918599",
  phoneLabel: "+880 1846 918599",
  facebook: "https://www.facebook.com/",
  linkedin: "https://www.linkedin.com/in/engr-billalhossain/",
};

export function currentLink(pathname: string, href: string) {
  if (pathname === href) return "page";
  if (href !== "/" && pathname.startsWith(href + "/")) return "location";
}
