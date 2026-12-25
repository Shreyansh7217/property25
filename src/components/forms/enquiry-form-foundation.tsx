"use client";

import * as React from "react";
import { z } from "zod";
import { CheckCircle2, PhoneCall, Mail, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { PhoneInput, TextareaWithCounter } from "@/components/ui/specialized-inputs";

export const enquiryFormSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name (at least 2 characters)."),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .or(z.literal("")),
  preferredContact: z.enum(["CALL", "WHATSAPP", "EMAIL"]),
  message: z.string().trim().max(500, "Message must stay within 500 characters."),
  consentAccepted: z.literal(true, {
    errorMap: () => ({
      message: "Please confirm consent before submitting your enquiry.",
    }),
  }),
});

export type EnquiryFormValues = z.infer<typeof enquiryFormSchema>;

export interface EnquiryFormFoundationProps {
  /** Async submit handler supplied by the feature layer (never hardcoded to production APIs here) */
  onSubmitEnquiry: (values: EnquiryFormValues) => Promise<void> | void;
  subjectLabel?: string;
  submitLabel?: string;
  consentLabel?: string;
  showPreferredContact?: boolean;
  defaultMessage?: string;
  className?: string;
}

/**
 * Reusable accessible Contact & Enquiry Form foundation.
 * - Un-preselected consent checkbox (never auto-opted-in)
 * - Zod client validation + accessible server error display
 * - Duplicate-submission guard while request is in flight
 */
export function EnquiryFormFoundation({
  onSubmitEnquiry,
  subjectLabel,
  submitLabel = "Send Enquiry",
  consentLabel = "I agree to be contacted by Property25 and the verified advertiser regarding this property.",
  showPreferredContact = true,
  defaultMessage = "",
  className,
}: EnquiryFormFoundationProps) {
  const formId = React.useId();
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [preferredContact, setPreferredContact] = React.useState<"CALL" | "WHATSAPP" | "EMAIL">("CALL");
  const [message, setMessage] = React.useState(defaultMessage);
  const [consentAccepted, setConsentAccepted] = React.useState(false);

  const [fieldErrors, setFieldErrors] = React.useState<Partial<Record<keyof EnquiryFormValues, string>>>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

  const clearFieldError = (key: keyof EnquiryFormValues) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    const parsed = enquiryFormSchema.safeParse({
      name,
      phone: phone.replace(/\D/g, ""),
      email,
      preferredContact,
      message,
      consentAccepted,
    });

    if (!parsed.success) {
      const nextErrors: Partial<Record<keyof EnquiryFormValues, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof EnquiryFormValues | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      await onSubmitEnquiry(parsed.data);
      setSubmitted(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error && err.message
          ? err.message
          : "Unable to submit your enquiry right now. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div
        role="status"
        className={cn(
          "rounded-xl border border-success/25 bg-success/10 p-5 text-foreground",
          className
        )}
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
          <div className="space-y-1.5">
            <h3 className="font-display text-base font-bold text-foreground">
              Enquiry details captured
            </h3>
            <p className="text-sm text-muted-foreground">
              {subjectLabel
                ? `Your enquiry for ${subjectLabel} has been recorded.`
                : "Your enquiry has been recorded."}
            </p>
            <Button
              type="button"
              variant="outline"
              size="compact"
              onClick={() => {
                setSubmitted(false);
                setConsentAccepted(false);
              }}
              className="mt-2"
            >
              Send another enquiry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className={cn("space-y-4", className)}
      aria-label={subjectLabel ? `Enquiry form for ${subjectLabel}` : "Property enquiry form"}
    >
      {subjectLabel ? (
        <div className="rounded-lg border border-border bg-warm px-3.5 py-2.5 text-xs font-medium text-slate-blue-700">
          Enquiring about: <strong className="text-foreground">{subjectLabel}</strong>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id={`${formId}-name`}
          label="Full Name"
          required
          error={fieldErrors.name}
        >
          <Input
            id={`${formId}-name`}
            name="name"
            autoComplete="name"
            placeholder="e.g. Aarav Sharma"
            value={name}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.name) || undefined}
            aria-describedby={fieldErrors.name ? `${formId}-name-error` : undefined}
            onChange={(e) => {
              setName(e.target.value);
              clearFieldError("name");
            }}
          />
        </FormField>

        <FormField
          id={`${formId}-phone`}
          label="Mobile Number"
          required
          error={fieldErrors.phone}
        >
          <PhoneInput
            id={`${formId}-phone`}
            name="phone"
            placeholder="9876543210"
            maxLength={10}
            value={phone}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.phone) || undefined}
            aria-describedby={fieldErrors.phone ? `${formId}-phone-error` : undefined}
            onChange={(e) => {
              setPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
              clearFieldError("phone");
            }}
          />
        </FormField>
      </div>

      <FormField
        id={`${formId}-email`}
        label="Email Address"
        description="Optional — receive brochure or visit confirmation by email."
        error={fieldErrors.email}
      >
        <Input
          id={`${formId}-email`}
          type="email"
          name="email"
          autoComplete="email"
          placeholder="aarav@example.com"
          value={email}
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.email) || undefined}
          aria-describedby={fieldErrors.email ? `${formId}-email-error` : `${formId}-email-description`}
          onChange={(e) => {
            setEmail(e.target.value);
            clearFieldError("email");
          }}
        />
      </FormField>

      {showPreferredContact ? (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-foreground">Preferred Contact Method</legend>
          <RadioGroup
            value={preferredContact}
            onValueChange={(next) => setPreferredContact(next as "CALL" | "WHATSAPP" | "EMAIL")}
            className="grid grid-cols-1 gap-2 sm:grid-cols-3"
          >
            {[
              { value: "CALL", label: "Phone Call", icon: PhoneCall },
              { value: "WHATSAPP", label: "WhatsApp", icon: MessageSquare },
              { value: "EMAIL", label: "Email", icon: Mail },
            ].map(({ value, label, icon: Icon }) => (
              <label
                key={value}
                htmlFor={`${formId}-pref-${value}`}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                  preferredContact === value
                    ? "border-primary bg-primary-subtle text-primary"
                    : "border-border bg-surface text-foreground hover:bg-section"
                )}
              >
                <RadioGroupItem id={`${formId}-pref-${value}`} value={value} />
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </label>
            ))}
          </RadioGroup>
        </fieldset>
      ) : null}

      <FormField
        id={`${formId}-message`}
        label="Message"
        error={fieldErrors.message}
      >
        <TextareaWithCounter
          id={`${formId}-message`}
          name="message"
          maxLength={500}
          placeholder="Share preferred visit dates or specific questions about floor plans and pricing..."
          value={message}
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.message) || undefined}
          onChange={(e) => {
            setMessage(e.target.value);
            clearFieldError("message");
          }}
        />
      </FormField>

      <div className="space-y-1.5">
        <label
          htmlFor={`${formId}-consent`}
          className="flex cursor-pointer items-start gap-2.5 rounded-md border border-border bg-surface-muted/60 p-3 text-xs leading-relaxed text-foreground"
        >
          <Checkbox
            id={`${formId}-consent`}
            checked={consentAccepted}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.consentAccepted) || undefined}
            onCheckedChange={(checked) => {
              setConsentAccepted(checked === true);
              clearFieldError("consentAccepted");
            }}
            className="mt-0.5"
          />
          <span>{consentLabel}</span>
        </label>
        {fieldErrors.consentAccepted ? (
          <p role="alert" className="text-xs font-medium text-destructive">
            {fieldErrors.consentAccepted}
          </p>
        ) : null}
      </div>

      {submitError ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive"
        >
          {submitError}
        </div>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        loading={isSubmitting}
        loadingText="Submitting..."
      >
        {submitLabel}
      </Button>
    </form>
  );
}
