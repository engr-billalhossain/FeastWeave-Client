import { z } from "zod";

import { support } from "./public-site";

// The site has no mail-delivery endpoint. These fields are validated here and
// then handed to the visitor's email app; we never claim to have sent anything.
export const contactTopics = [
  { value: "event", label: "Event enquiry", subject: "Event enquiry" },
  { value: "menu", label: "Menu question", subject: "Menu question" },
  { value: "booking", label: "Booking or payment", subject: "Booking support" },
  { value: "partner", label: "Becoming a catering partner", subject: "Catering partner enquiry" },
] as const;

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80, "Use at most 80 characters."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "Use at most 254 characters.")
    .pipe(z.email("Enter a valid email address.")),
  topic: z.enum(["event", "menu", "booking", "partner"], {
    error: "Choose a topic for your message.",
  }),
  message: z
    .string()
    .trim()
    .min(20, "Tell us a little more — at least 20 characters.")
    .max(2000, "Use at most 2,000 characters."),
});

export type ContactValues = z.infer<typeof contactSchema>;

export function contactMailto(values: ContactValues) {
  const topic = contactTopics.find((item) => item.value === values.topic);
  const subject = `${topic?.subject ?? "Enquiry"} from ${values.name}`;
  const body = [
    "Hello FeastWeave,",
    "",
    values.message,
    "",
    "—",
    `Name: ${values.name}`,
    `Email: ${values.email}`,
  ].join("\n");

  return `mailto:${support.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
