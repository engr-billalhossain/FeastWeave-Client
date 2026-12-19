"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowUpRight, MailCheck } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea, controlStyles } from "@/components/ui/input";
import { contactMailto, contactSchema, contactTopics, type ContactValues } from "@/lib/contact";

export function ContactForm() {
  const [draft, setDraft] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactValues>({ resolver: zodResolver(contactSchema), mode: "onSubmit" });

  const submit = handleSubmit(
    (values) => setDraft(contactMailto(values)),
    () => setDraft(null),
  );

  return (
    <form
      onSubmit={submit}
      onChangeCapture={() => draft && setDraft(null)}
      noValidate
      className="grid gap-5"
    >
      <p className="text-sm leading-relaxed text-muted-foreground">
        This form checks your details and prepares an email in your own mail app. FeastWeave does
        not send it for you — you review and send the message there.
      </p>

      <Field label="Your name" error={errors.name?.message}>
        <Input
          {...register("name")}
          autoComplete="name"
          placeholder="Your full name"
          maxLength={80}
          required
        />
      </Field>

      <Field label="Email address" error={errors.email?.message}>
        <Input
          {...register("email")}
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          maxLength={254}
          required
        />
      </Field>

      <Field label="Topic" error={errors.topic?.message}>
        <select {...register("topic")} className={controlStyles} defaultValue="" required>
          <option value="" disabled>
            Choose a topic
          </option>
          {contactTopics.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label="Message"
        description="For event enquiries, include the date, venue and approximate guest count."
        error={errors.message?.message}
      >
        <Textarea
          {...register("message")}
          rows={5}
          maxLength={2000}
          placeholder="How can we help?"
          required
        />
      </Field>

      {draft && (
        <div role="status" className="rounded-xl border border-primary/20 bg-secondary/60 p-4">
          <p className="flex items-start gap-2 font-medium text-primary">
            <MailCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-gold" />
            Your message is ready to review.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Open the prepared email, check it and press Send in your mail app. Nothing has been
            delivered yet; if your mail app did not open, use the link below.
          </p>
          <Button asChild className="mt-4 rounded-full">
            <a href={draft}>
              Open prepared email <ArrowUpRight aria-hidden="true" />
            </a>
          </Button>
        </div>
      )}

      <Button type="submit" size="lg" className="w-full gap-3 rounded-full sm:w-auto">
        Prepare email <ArrowUpRight aria-hidden="true" />
      </Button>
    </form>
  );
}
