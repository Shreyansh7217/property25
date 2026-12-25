"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Loader2,
  MapPin,
  PhoneCall,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export interface PublicListingRequestFormProps {
  cities: Array<{ id: string; name: string; slug: string }>;
  propertyTypes: string[];
}

const DEFAULT_PROPERTY_TYPES = [
  "Residential Apartment / Flat",
  "Independent House / Villa",
  "Independent Builder Floor",
  "Residential Plot / Land",
  "Commercial Office Space",
  "Retail Shop / Showroom",
  "Warehouse / Industrial Shed",
  "PG / Co-living Property",
];

export function PublicListingRequestForm({
  cities,
  propertyTypes,
}: PublicListingRequestFormProps) {
  const typeOptions =
    propertyTypes.length > 0 ? propertyTypes : DEFAULT_PROPERTY_TYPES;

  const [fullName, setFullName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [intention, setIntention] = React.useState<"SELL" | "RENT" | "LEASE">("SELL");
  const [propertyType, setPropertyType] = React.useState(typeOptions[0] ?? "Residential Apartment / Flat");
  const [city, setCity] = React.useState(cities[0]?.name ?? "Bengaluru");
  const [locality, setLocality] = React.useState("");
  const [expectedPriceInr, setExpectedPriceInr] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [consentAccepted, setConsentAccepted] = React.useState(false);
  const [websiteHoneypot, setWebsiteHoneypot] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [submitted, setSubmitted] = React.useState<{
    enquiryId: string;
    referenceCode: string;
    message: string;
  } | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const response = await fetch("/api/public/listing-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          intention,
          propertyType: propertyType.trim(),
          city: city.trim(),
          locality: locality.trim(),
          expectedPriceInr: expectedPriceInr.trim() || null,
          message: message.trim(),
          consentAccepted,
          websiteHoneypot,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setErrorMsg(
          data?.message ??
            data?.error ??
            "Could not submit your listing request. Please verify your details."
        );
        return;
      }

      setSubmitted({
        enquiryId: data.enquiryId,
        referenceCode: data.referenceCode,
        message: data.message,
      });
    } catch {
      setErrorMsg("Network error while submitting your listing request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <Card className="mx-auto max-w-3xl border-emerald-500/35 bg-surface shadow-elevated">
        <CardContent className="space-y-5 p-6 sm:p-10">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <Badge variant="success">Listing Request Recorded</Badge>
              <h2 className="font-display text-2xl font-bold text-foreground">
                Thank you, {fullName}. Your request is queued for verification.
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {submitted.message}
              </p>
              <div className="rounded-xl border border-border bg-surface-muted/60 p-4 text-xs">
                <p className="font-mono font-semibold text-foreground">
                  Request Reference: {submitted.referenceCode}
                </p>
                <p className="mt-1 text-muted-foreground">
                  Important note: Submitting a listing request does not automatically publish a property. Our team verifies ownership/authorization, photographs, and pricing details before publishing to the live marketplace.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSubmitted(null);
                setLocality("");
                setExpectedPriceInr("");
                setMessage("");
              }}
            >
              Submit Another Property Request
            </Button>
            <Button asChild variant="primary">
              <Link href="/properties">Browse Live Properties</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left: Listing Request Form */}
      <Card className="border-border bg-surface shadow-elevated lg:col-span-8">
        <CardContent className="p-6 sm:p-8">
          <div className="mb-6 space-y-1.5 border-b border-border pb-5">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Assisted Property Onboarding
            </p>
            <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
              Submit Your Property Listing Request
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Share your property details below. No account registration is required—our curation and verification desk will review your submission and coordinate publication.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Anti-spam honeypot */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="lsf-website-hp">Website</label>
              <input
                id="lsf-website-hp"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={websiteHoneypot}
                onChange={(e) => setWebsiteHoneypot(e.target.value)}
              />
            </div>

            {/* Listing Intention */}
            <div>
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                1. Listing Purpose *
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { code: "SELL", label: "Sell Property", sub: "Outright residential, commercial or plot sale" },
                    { code: "RENT", label: "Rent / PG", sub: "Monthly residential rental or co-living" },
                    { code: "LEASE", label: "Commercial Lease", sub: "Office, retail, warehouse or land lease" },
                  ] as const
                ).map((item) => {
                  const active = intention === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setIntention(item.code)}
                      className={`rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-primary bg-primary-subtle/60 ring-1 ring-primary shadow-subtle"
                          : "border-border bg-surface hover:bg-warm/40"
                      }`}
                    >
                      <span className="block text-xs font-bold text-foreground sm:text-sm">
                        {item.label}
                      </span>
                      <span className="mt-0.5 hidden text-[11px] text-muted-foreground sm:block">
                        {item.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Contact Details */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="lst-full-name" className="mb-1.5 block text-xs font-semibold text-foreground">
                  Full Name *
                </label>
                <input
                  id="lst-full-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Rajesh Mehta"
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="lst-phone" className="mb-1.5 block text-xs font-semibold text-foreground">
                  Mobile Number (India) *
                </label>
                <input
                  id="lst-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="lst-email" className="mb-1.5 block text-xs font-semibold text-foreground">
                  Email Address *
                </label>
                <input
                  id="lst-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            {/* Property Classification & Location */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="lst-property-type" className="mb-1.5 block text-xs font-semibold text-foreground">
                  Property Type *
                </label>
                <select
                  id="lst-property-type"
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-accent focus:outline-none"
                >
                  {typeOptions.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="lst-expected-price" className="mb-1.5 block text-xs font-semibold text-foreground">
                  Expected Price / Monthly Rent (INR)
                </label>
                <input
                  id="lst-expected-price"
                  type="text"
                  maxLength={80}
                  value={expectedPriceInr}
                  onChange={(e) => setExpectedPriceInr(e.target.value)}
                  placeholder={intention === "SELL" ? "e.g., ₹1.85 Cr" : "e.g., ₹55,000 / month"}
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="lst-city" className="mb-1.5 block text-xs font-semibold text-foreground">
                  City *
                </label>
                <select
                  id="lst-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-accent focus:outline-none"
                >
                  {cities.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                  {cities.length === 0 ? <option value="Bengaluru">Bengaluru</option> : null}
                </select>
              </div>

              <div>
                <label htmlFor="lst-locality" className="mb-1.5 block text-xs font-semibold text-foreground">
                  Locality / Sector / Project *
                </label>
                <input
                  id="lst-locality"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="e.g., Whitefield, Sector 65, Indiranagar"
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            {/* Property Details Message */}
            <div>
              <label htmlFor="lst-message" className="mb-1.5 block text-xs font-semibold text-foreground">
                Property Details &amp; Specifications *
              </label>
              <textarea
                id="lst-message"
                required
                minLength={10}
                maxLength={2000}
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share configuration (BHK/carpet area), floor, furnishing, possession status, RERA number (if applicable), and preferred callback time..."
                className="w-full rounded-lg border border-border bg-background p-3 text-sm text-foreground focus:border-accent focus:outline-none"
              />
            </div>

            {/* Consent */}
            <label className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-muted/50 p-3.5 text-xs leading-relaxed text-muted-foreground">
              <input
                type="checkbox"
                required
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-border accent-accent"
              />
              <span>
                I confirm that I am the property owner or authorized representative and consent to property25 contacting me via phone or email to verify and curate this listing request.
              </span>
            </label>

            {errorMsg ? (
              <div
                role="alert"
                className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
              >
                {errorMsg}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-muted-foreground">
                All submissions are reviewed by our moderation desk before going live.
              </p>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting}
                className="gap-2 font-semibold"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Submitting Request…</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Submit Property Listing Request</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Right Column: How Assisted Onboarding Works */}
      <div className="space-y-5 lg:col-span-4">
        <Card className="border-border bg-surface shadow-subtle">
          <CardContent className="space-y-4 p-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-foreground">
                  How Listing Publication Works
                </h3>
                <p className="text-xs text-muted-foreground">
                  Quality-checked marketplace inventory
                </p>
              </div>
            </div>

            <ol className="space-y-3 text-xs leading-relaxed text-muted-foreground">
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                  1
                </span>
                <span>
                  <strong className="text-foreground">Submit Property Summary:</strong> Provide your contact information, locality, and key specifications using this form.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                  2
                </span>
                <span>
                  <strong className="text-foreground">Verification &amp; Media Review:</strong> Our onboarding desk verifies property facts, RERA details (where applicable), and high-resolution photographs.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                  3
                </span>
                <span>
                  <strong className="text-foreground">Controlled Publication:</strong> Once approved by the Super Admin moderation team, your listing goes live across property25 search and city discovery pages.
                </span>
              </li>
            </ol>
          </CardContent>
        </Card>

        <Card className="border-border bg-surface shadow-subtle">
          <CardContent className="space-y-3 p-6 text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">Supported Property Categories</p>
            <ul className="space-y-2">
              <li className="flex items-center gap-2">
                <Building2 className="h-3.5 w-3.5 text-primary" />
                <span>Residential Apartments, Villas &amp; Builder Floors</span>
              </li>
              <li className="flex items-center gap-2">
                <Building2 className="h-3.5 w-3.5 text-primary" />
                <span>Commercial Offices, Retail &amp; Warehouses</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                <span>Residential Plots, Land &amp; PG / Co-living</span>
              </li>
            </ul>
            <div className="border-t border-border pt-3">
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                <span>Need direct assistance? Contact our support desk</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
