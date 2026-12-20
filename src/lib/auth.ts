import { z } from "zod";
import { dashboardPaths, type Role } from "./navigation-session";

export const viewerSchema = z.object({
  user: z.object({
    id: z.string().min(1),
    name: z.string(),
    email: z.string(),
    emailVerified: z.boolean().optional(),
    image: z.string().nullish(),
  }),
  session: z.object({ expiresAt: z.coerce.date() }),
  role: z.enum(["Customer", "Manager", "Admin"]),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address.")),
  password: z.string().min(1, "Enter your password.").max(128, "Use at most 128 characters."),
});
export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Use at least 8 characters.")
      .max(128, "Use at most 128 characters."),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((fields) => fields.password === fields.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don’t match.",
  });
export const forgotPasswordSchema = loginSchema.pick({ email: true });
export const registerSchema = resetPasswordSchema.safeExtend({
  name: z.string().trim().min(2, "Enter your name.").max(80, "Use at most 80 characters."),
  email: loginSchema.shape.email,
});

export type AuthQuery = { returnTo?: string | string[]; error?: string | string[] };

// Only accept site routes. Never send user-provided URLs directly to the router or Google.
export function safeReturnPath(value: AuthQuery["returnTo"], role?: Role) {
  if (
    typeof value !== "string" ||
    value.length > 1024 ||
    !/^\/(?!\/)/.test(value) ||
    /[\\\s]/.test(value)
  )
    return;
  const path = value.split(/[?#]/, 1)[0]!;
  if (
    !/^\/(?:about|contact|packages(?:\/[\w-]+)?|book\/[\w-]+|dashboard\/(?:customer|manager|admin)(?:\/[\w-]+)*)?$/.test(
      path,
    )
  )
    return;
  if (role && path.startsWith("/dashboard/") && path.split("/")[2] !== role.toLowerCase()) return;
  if (role && path.startsWith("/book/") && role !== "Customer") return;
  return value;
}

export function afterAuth(returnTo: AuthQuery["returnTo"], role: Role) {
  return safeReturnPath(returnTo, role) ?? dashboardPaths[role];
}

export function authPath(path: "/login" | "/register", returnTo?: string) {
  return returnTo ? path + "?" + new URLSearchParams({ returnTo }) : path;
}

export function authError(code?: string, status?: number) {
  switch (code) {
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "That email is already registered. Sign in instead.";
    case "INVALID_EMAIL_OR_PASSWORD":
    case "INVALID_PASSWORD":
    case "INVALID_CREDENTIALS":
      return "The email or password is incorrect. Please try again.";
    case "INVALID_AUTH_INPUT":
      return "Check your name, email and password and try again.";
    case "INVALID_EMAIL":
      return "Enter a valid email address.";
    case "PASSWORD_TOO_SHORT":
      return "Use at least 8 characters.";
    case "PASSWORD_TOO_LONG":
      return "Use at most 128 characters.";
    case "ACCOUNT_UNAVAILABLE":
      return "This account is unavailable. Please contact support.";
    case "GOOGLE_UNAVAILABLE":
      return "Google sign-in is unavailable. Please use email instead.";
    case "access_denied":
    case "ACCESS_DENIED":
      return "Google sign-in was cancelled. Try again or use email.";
    case "INVALID_ORIGIN":
      return "Please sign in from the configured FeastWeave site.";
    case "AUTH_UNAVAILABLE":
      return "Sign-in is temporarily unavailable. Please try again later.";
  }
  if (status === 429) return "Too many attempts. Please wait a minute and try again.";
  if (status === 401) return "The email or password is incorrect. Please try again.";
  return "Couldn’t complete sign-in. Check your connection and try again.";
}
