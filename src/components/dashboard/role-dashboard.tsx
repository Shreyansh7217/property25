import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  FileCheck2,
  Heart,
  Home,
  KeyRound,
  Layers,
  MapPin,
  Search,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { getCurrentActor } from "@/lib/auth/session";
import { getOwnAccount } from "@/modules/auth/account-service";
import { listBuyerEnquiriesAndVisits } from "@/modules/crm/enquiry-service";
import { listUserSavedProperties } from "@/modules/properties/saved-property-service";
import { prisma } from "@/lib/db/client";
import type { PlatformRoleType } from "@/types";
import { getAuthPageCopy } from "@/modules/auth/cms-copy";
import { CustomerAccountOverview } from "@/components/customer-account/customer-account-overview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SavedSearchesManager } from "@/components/dashboard/saved-searches-manager";

type DashboardRole = "BUYER" | "TENANT" | "OWNER" | "BROKER" | "BUILDER";

const DEFAULT_ROLE_LABELS: Record<
  DashboardRole,
  {
    eyebrow: string;
    title: string;
    summary: string;
    heroImage: string;
    heroAlt: string;
  }
> = {
  BUYER: {
    eyebrow: "Homebuyer Workspace",
    title: "Track shortlisted homes and saved searches",
    summary: "Compare properties, refine budget brackets, and organize enquiries across cities.",
    heroImage: "/images/hero/luxury-living-interior.jpg",
    heroAlt: "Sunlit contemporary living space",
  },
  TENANT: {
    eyebrow: "Tenant & Co-living Workspace",
    title: "Manage your rental and PG search",
    summary: "Keep shortlisted rental homes, PG preferences, and owner enquiries in one place.",
    heroImage: "/images/categories/pg-coliving.jpg",
    heroAlt: "Bright contemporary co-living studio interior",
  },
  OWNER: {
    eyebrow: "Property Owner Workspace",
    title: "Prepare and manage your property assets",
    summary: "Keep ownership details current and respond to qualified buyer or tenant enquiries.",
    heroImage: "/images/categories/residential-apartments.jpg",
    heroAlt: "Contemporary metropolitan apartment tower",
  },
  BROKER: {
    eyebrow: "Channel Partner Workspace",
    title: "Agency operations, RERA verification & pipeline",
    summary: "Maintain brokerage credentials, track client enquiries, and align inventory taxonomy.",
    heroImage: "/images/categories/commercial-offices.jpg",
    heroAlt: "Modern corporate office tower",
  },
  BUILDER: {
    eyebrow: "Enterprise Developer Workspace",
    title: "Developer credentials, projects & city presence",
    summary: "Oversee registered company details, RERA verification status, and project readiness.",
    heroImage: "/images/categories/independent-villas.jpg",
    heroAlt: "Luxury modern residential architecture",
  },
};

export async function RoleDashboard({ role: inputRole }: { role: DashboardRole }) {
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect(`/login?redirectTo=${encodeURIComponent(`/dashboard/${inputRole.toLowerCase()}`)}`);
  }

  const account = await getOwnAccount(actor);
  const onboardingOnly =
    (inputRole === "BROKER" || inputRole === "BUILDER") &&
    account.profile?.accountType === inputRole &&
    actor.roles.includes("BUYER");

  if (!actor.roles.includes(inputRole as PlatformRoleType) && !onboardingOnly) {
    redirect("/dashboard");
  }

  // Buyer & Tenant customer overview uses the dedicated Phase 28 Property25 Customer Account experience
  if (inputRole === "BUYER" || inputRole === "TENANT") {
    const seekerRole: "BUYER" | "TENANT" = inputRole;
    const [
      savedList,
      savedSearches,
      enquiriesBundle,
      unreadNotifications,
    ] = await Promise.all([
      listUserSavedProperties(actor),
      prisma.savedSearch.findMany({
        where: { userId: actor.userId, isActive: true },
        orderBy: { updatedAt: "desc" },
        take: 12,
        select: {
          id: true,
          name: true,
          purposeCode: true,
          serializedQuery: true,
          alertFrequency: true,
        },
      }),
      listBuyerEnquiriesAndVisits(actor),
      prisma.notification.count({
        where: { userId: actor.userId, readAt: null, archivedAt: null },
      }),
    ]);

    const filteredSaved =
      seekerRole === "TENANT"
        ? savedList.items.filter(
            (item) =>
              item.transactionType === "RENT" ||
              item.transactionType === "PG" ||
              item.listingPurposeCode === "RENT" ||
              item.listingPurposeCode === "LEASE"
          )
        : savedList.items;

    return (
      <CustomerAccountOverview
        role={seekerRole}
        account={{
          fullName: account.fullName,
          email: account.email,
          phone: account.phone,
          avatarUrl: account.avatarUrl,
          status: account.status,
          emailVerified: Boolean(account.emailVerifiedAt),
          phoneVerified: Boolean(account.phoneVerifiedAt),
          preferredCity: account.profile?.preferredCity ?? null,
          createdAt: account.createdAt,
          lastLoginAt: account.lastLoginAt,
        }}
        counts={{
          savedProperties: filteredSaved.length,
          savedSearches: savedSearches.length,
          sentEnquiries: enquiriesBundle.items.length,
          unreadNotifications,
        }}
        savedPropertiesPreview={filteredSaved.slice(0, 4)}
        savedSearches={savedSearches}
        recentEnquiries={enquiriesBundle.items.slice(0, 4).map((enq) => ({
          id: enq.id,
          propertyTitle: enq.property?.title ?? "Property Enquiry",
          propertySlug: enq.property?.slug ?? null,
          isLive: Boolean(enq.property?.isLive),
          locality: enq.property?.locality ?? null,
          city: enq.property?.city ?? null,
          price: enq.property?.price ?? null,
          buyerStatusLabel: enq.buyerStatusLabel,
          buyerStatusTone: enq.buyerStatusTone,
          createdAt: enq.createdAt,
          siteVisitCount: enq.siteVisits.length,
        }))}
      />
    );
  }
  const role = inputRole as DashboardRole;

  const [
    savedProperties,
    savedRentalProperties,
    savedSearches,
    savedRentalSearches,
    sentEnquiries,
    receivedEnquiries,
    listedProperties,
    recentSavedSearches,
  ] = await Promise.all([
    prisma.savedProperty.count({ where: { userId: actor.userId } }),
    role === "TENANT"
      ? prisma.savedProperty.count({
          where: {
            userId: actor.userId,
            property: {
              deletedAt: null,
              status: "ACTIVE",
              OR: [
                { transactionType: { in: ["RENT", "PG"] } },
                { listingPurposeCode: { in: ["RENT", "LEASE"] } },
              ],
            },
          },
        })
      : Promise.resolve(0),
    prisma.savedSearch.count({ where: { userId: actor.userId, isActive: true } }),
    role === "TENANT"
      ? prisma.savedSearch.count({
          where: {
            userId: actor.userId,
            isActive: true,
            OR: [
              { transactionType: { in: ["RENT", "PG"] } },
              { purposeCode: { in: ["RENT", "LEASE"] } },
            ],
          },
        })
      : Promise.resolve(0),
    prisma.enquiry.count({ where: { senderId: actor.userId } }),
    prisma.enquiry.count({ where: { recipientUserId: actor.userId } }),
    prisma.property.count({
      where: {
        OR: [{ ownerId: actor.userId }, { listedById: actor.userId }],
        deletedAt: null,
      },
    }),
    role === "BUYER" || role === "TENANT"
      ? prisma.savedSearch.findMany({
          where: { userId: actor.userId, isActive: true },
          orderBy: { updatedAt: "desc" },
          take: 10,
          select: {
            id: true,
            name: true,
            purposeCode: true,
            serializedQuery: true,
            alertFrequency: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const roleMeta = DEFAULT_ROLE_LABELS[role];
  const current = await getAuthPageCopy(`dashboard-${role.toLowerCase()}`, {
    title: roleMeta.title,
    summary: roleMeta.summary,
  });
  const verification = account.businessVerification.find((item) => item.type === role);
  const firstName = account.fullName.split(" ")[0] || account.fullName;

  const isProfessional = role === "BROKER" || role === "BUILDER";

  const metrics =
    role === "BUYER"
      ? [
          { label: "Saved properties", value: savedProperties, icon: Heart, href: "/dashboard/buyer/saved-properties", note: "From your shortlist" },
          { label: "Saved searches", value: savedSearches, icon: Search, href: "/properties?purpose=buy", note: "Active query presets" },
          { label: "Sent enquiries", value: sentEnquiries, icon: UserRound, href: "/dashboard/buyer/enquiries", note: "Track status & visits" },
          { label: "Preferred city", value: account.profile?.preferredCity ?? "Not set", icon: MapPin, href: "/dashboard/profile", note: "Discovery focus" },
        ]
      : role === "TENANT"
        ? [
            { label: "Shortlisted rentals", value: savedRentalProperties, icon: Heart, href: "/dashboard/buyer/saved-properties?purpose=rent", note: "Homes & PGs saved" },
            { label: "Rental searches", value: savedRentalSearches, icon: KeyRound, href: "/properties?purpose=rent", note: "Saved rental criteria" },
            { label: "Enquiries sent", value: sentEnquiries, icon: UserRound, href: "/dashboard/buyer/enquiries?purpose=rent", note: "Landlord & PG outreach" },
            { label: "Preferred city", value: account.profile?.preferredCity ?? "Not set", icon: MapPin, href: "/dashboard/profile", note: "Search corridor" },
          ]
        : role === "OWNER"
          ? [
              { label: "My properties", value: listedProperties, icon: Home, href: "/dashboard/owner/properties", note: "Live database records" },
              { label: "Received enquiries", value: receivedEnquiries, icon: UserRound, href: "/dashboard/owner/enquiries", note: "Buyer & tenant leads" },
              { label: "Saved benchmarks", value: savedProperties, icon: Heart, href: "/search?intent=buy", note: "Comparable properties" },
              { label: "Ownership status", value: account.ownerProfile?.ownershipType ?? "Unset", icon: FileCheck2, href: "/dashboard/profile", note: "Owner profile" },
            ]
          : role === "BROKER"
            ? [
                { label: "Managed listings", value: listedProperties, icon: Building2, href: "/dashboard/broker/properties", note: "Real database inventory" },
                { label: "Client enquiries", value: receivedEnquiries, icon: UserRound, href: "/dashboard/broker/leads", note: "Lead pipeline & CRM" },
                { label: "Agency city", value: account.brokerProfile?.city ?? "Unset", icon: MapPin, href: "/dashboard/profile", note: "Operating base" },
                { label: "Review state", value: verification?.status?.replaceAll("_", " ") ?? "Not submitted", icon: Briefcase, href: "/dashboard/profile", note: "Partner verification" },
              ]
            : [
                { label: "Portfolio listings", value: listedProperties, icon: Building2, href: "/dashboard/builder/properties", note: "Database units" },
                { label: "Buyer enquiries", value: receivedEnquiries, icon: UserRound, href: "/dashboard", note: "Project inquiries" },
                {
                  label: "Operating cities",
                  value: Array.isArray(account.builderProfile?.operatingCities)
                    ? account.builderProfile.operatingCities.length
                    : 0,
                  icon: Layers,
                  href: "/dashboard/profile",
                  note: "Configured footprint",
                },
                { label: "Business review", value: verification?.status?.replaceAll("_", " ") ?? "Not submitted", icon: ShieldCheck, href: "/dashboard/profile", note: "Developer clearance" },
              ];

  return (
    <div className="space-y-6">
      {/* Role Header with Architectural Visual Accent */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-primary text-primary-foreground shadow-elevated">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-5 p-6 sm:p-8 lg:col-span-8">
            <div className="space-y-2.5">
              <Badge className="w-fit border border-white/15 bg-white/10 text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-200">
                {roleMeta.eyebrow}
              </Badge>
              <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {current.title}
              </h2>
              <p className="max-w-2xl text-sm leading-6 text-slate-300">
                Welcome back, <span className="font-semibold text-white">{firstName}</span>. {current.summary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {role === "OWNER" || role === "BROKER" || role === "BUILDER" ? (
                <>
                  <Button asChild variant="accent" size="sm" className="gap-1.5">
                    <Link href="/post-property">
                      <span>Post New Property</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="border-white/25 bg-white/5 text-white hover:bg-white/15 hover:text-white"
                  >
                    <Link href={`/dashboard/${role.toLowerCase()}/properties`}>
                      <Building2 className="h-4 w-4" aria-hidden="true" />
                      <span>Manage Properties</span>
                    </Link>
                  </Button>
                </>
              ) : (
                <Button asChild variant="accent" size="sm" className="gap-1.5">
                  <Link href="/dashboard/profile">
                    <span>Manage Profile</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              )}
              <Button
                asChild
                variant="outline"
                size="sm"
                className="border-white/25 bg-white/5 text-white hover:bg-white/15 hover:text-white"
              >
                <Link href="/properties">
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  <span>Explore Taxonomy</span>
                </Link>
              </Button>
            </div>
          </div>

          <div className="relative hidden min-h-[190px] border-l border-white/10 lg:col-span-4 lg:block">
            <Image
              src={roleMeta.heroImage}
              alt={roleMeta.heroAlt}
              fill
              sizes="360px"
              className="object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-primary via-primary/30 to-transparent" />
          </div>
        </div>
      </div>

      {/* Business Verification Banner for Brokers & Builders */}
      {isProfessional ? (
        <div
          className={
            verification?.status === "VERIFIED"
              ? "flex flex-col gap-4 rounded-2xl border border-success/30 bg-success/10 p-5 sm:flex-row sm:items-center sm:justify-between"
              : "flex flex-col gap-4 rounded-2xl border border-warning/35 bg-warning/10 p-5 sm:flex-row sm:items-center sm:justify-between"
          }
        >
          <div className="flex items-start gap-3.5">
            <ShieldCheck
              className={
                verification?.status === "VERIFIED"
                  ? "mt-0.5 h-5 w-5 shrink-0 text-success"
                  : "mt-0.5 h-5 w-5 shrink-0 text-warning"
              }
              aria-hidden="true"
            />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base font-semibold text-foreground">
                  Business verification:{" "}
                  {verification?.status?.replaceAll("_", " ") ?? "Not submitted"}
                </h3>
                {role === "BROKER" && account.brokerProfile?.reraRegistrationNo ? (
                  <Badge variant="outline" className="text-[11px]">
                    RERA: {account.brokerProfile.reraRegistrationNo}
                  </Badge>
                ) : null}
                {role === "BUILDER" && account.builderProfile?.reraRegistrationNo ? (
                  <Badge variant="outline" className="text-[11px]">
                    RERA: {account.builderProfile.reraRegistrationNo}
                  </Badge>
                ) : null}
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {verification?.status === "VERIFIED"
                  ? "Your business verification is approved and professional workspace capabilities are active."
                  : verification?.status === "PENDING_REVIEW"
                    ? "Your submitted business record is queued for admin compliance review."
                    : "Complete your agency or developer profile details and submit them for administrator verification."}
              </p>
              {verification?.decisionReason ? (
                <p className="text-xs font-medium text-foreground">
                  Reviewer note: {verification.decisionReason}
                </p>
              ) : null}
            </div>
          </div>

          <Button asChild variant="outline" size="sm" className="shrink-0">
            <Link href="/dashboard/profile">
              <span>Review business profile</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      ) : null}

      {/* Real Database Summary Metric Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon, href, note }) => (
          <Link
            key={label}
            href={href}
            className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-5 shadow-subtle transition-all duration-150 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-card"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {label}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-muted text-accent">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-4">
              <p className="truncate font-display text-2xl font-bold text-foreground group-hover:text-accent">
                {value}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{note}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Role-Specific Workflow Workspace Grid */}
      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        <Card className="shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle>
              {role === "BUYER"
                ? "Shortlisting & Discovery Foundations"
                : role === "TENANT"
                  ? "Rental & Co-living Discovery Shortcuts"
                  : role === "OWNER"
                    ? "Property Preparation & Verification Checklist"
                    : role === "BROKER"
                      ? "Agency Operations & Inventory Foundations"
                      : "Developer Company & Project Foundations"}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {role === "BUYER"
                ? "Curated entry points tailored to residential buyers using real database taxonomy."
                : role === "TENANT"
                  ? "Jump directly into verified rental homes, PG accommodations, and metro corridors."
                  : role === "OWNER"
                    ? "Prepare ownership records ahead of full property publishing workflows."
                    : role === "BROKER"
                      ? "Manage agency profile metadata and explore live property classification schemas."
                      : "Keep corporate registration details, operating markets, and RERA info current."}
            </p>
          </CardHeader>
          <CardContent className="divide-y divide-border pt-2">
            {(role === "BUYER"
              ? [
                  {
                    title: "Browse Residential Properties for Purchase",
                    description: "Filter apartments, builder floors, independent houses, and villas across India.",
                    href: "/properties?purpose=buy&category=residential",
                  },
                  {
                    title: "Explore Ready-to-Move Homes",
                    description: "Search active completed properties directly via live marketplace search.",
                    href: "/search?intent=buy&status=READY_TO_MOVE",
                  },
                  {
                    title: "Update Preferred Discovery City",
                    description: "Set your target city and contact preferences in your profile.",
                    href: "/dashboard/profile",
                  },
                ]
              : role === "TENANT"
                ? [
                    {
                      title: "Browse PG & Co-living Residences",
                      description: "Inspect boys, girls, unisex PG, and co-living field configurations.",
                      href: "/properties?purpose=rent&category=pg-coliving",
                    },
                    {
                      title: "Search Rental Apartments & Homes",
                      description: "Explore residential rental options filtered by location and budget.",
                      href: "/search?intent=rent",
                    },
                    {
                      title: "Explore Flexible Coworking Desks",
                      description: "Browse coworking and managed office subtypes by city corridor.",
                      href: "/properties?purpose=rent&category=coworking",
                    },
                  ]
                : role === "OWNER"
                  ? [
                      {
                        title: "Verify Your Ownership Details & Preferred City",
                        description: "Complete your owner profile so enquiries and future property drafts pre-fill accurately.",
                        href: "/dashboard/profile",
                      },
                      {
                        title: "Preview Subtype Requirements by Category",
                        description: "Review carpet area, floor, furnishing, or plot fields required per property subtype.",
                        href: "/properties",
                      },
                      {
                        title: "Secure Account Password & Active Sessions",
                        description: "Review active devices and configure enquiry notification preferences.",
                        href: "/dashboard/settings",
                      },
                    ]
                  : role === "BROKER"
                    ? [
                        {
                          title: "Update Agency Profile & RERA Registration",
                          description: `Agency: ${account.brokerProfile?.agencyName || "Not set"} · Work city: ${account.brokerProfile?.city || "Not set"}`,
                          href: "/dashboard/profile",
                        },
                        {
                          title: "Inspect Commercial & Residential Subtype Schemas",
                          description: "Review attribute definitions required across residential, office, retail, and warehouse assets.",
                          href: "/properties",
                        },
                        {
                          title: "Review Device Sessions & Security Alerts",
                          description: "Audit active sign-in sessions across partner devices.",
                          href: "/dashboard/sessions",
                        },
                      ]
                    : [
                        {
                          title: "Maintain Registered Company & Authorized Representative",
                          description: `${account.builderProfile?.companyName || "Company pending"} · ${account.builderProfile?.registeredBusinessName || "Legal name unset"}`,
                          href: "/dashboard/profile",
                        },
                        {
                          title: "View New Residential Projects Search Track",
                          description: "Preview how developer projects surface in the public project discovery experience.",
                          href: "/search?intent=projects",
                        },
                        {
                          title: "Configure Land, Apartment & Villa Field Standards",
                          description: "Explore taxonomy field definitions applied to residential and plotted developments.",
                          href: "/properties?category=residential",
                        },
                      ]
            ).map((step) => (
              <Link
                key={step.title}
                href={step.href}
                className="group flex items-center justify-between gap-4 py-4 first:pt-2 last:pb-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground transition-colors group-hover:text-accent">
                    {step.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {step.description}
                  </p>
                </div>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle>Account Governance</CardTitle>
            <p className="text-xs text-muted-foreground">
              Real-time state from your verified property25 account record.
            </p>
          </CardHeader>
          <CardContent className="space-y-4 pt-5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Account status</span>
              <Badge variant={account.status === "ACTIVE" ? "success" : "warning"}>
                {account.status.replaceAll("_", " ")}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Email verification</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <CheckCircle2
                  className={account.emailVerifiedAt ? "h-4 w-4 text-success" : "h-4 w-4 text-warning"}
                  aria-hidden="true"
                />
                {account.emailVerifiedAt ? "Verified" : "Pending"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Active role</span>
              <Badge variant="accent">
                {(actor.activeRole ?? role).replaceAll("_", " ")}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Phone contact</span>
              <span className="font-medium text-foreground">{account.phone ?? "Not provided"}</span>
            </div>

            <div className="rounded-xl border border-border bg-surface-muted/50 p-3.5 text-xs leading-5 text-muted-foreground">
              All metrics above reflect live database counts scoped strictly to your account. Zero placeholder or fabricated statistics are displayed.
            </div>
          </CardContent>
        </Card>
      </div>

      {role === "BUYER" || role === "TENANT" ? (
        <Card className="shadow-subtle">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
            <div>
              <CardTitle>Your Saved Searches</CardTitle>
              <p className="text-xs text-muted-foreground">
                Rename, adjust alert frequency, reapply, or delete your saved criteria.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href={`/properties?purpose=${role === "TENANT" ? "rent" : "buy"}`}>
                Open Search
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="pt-4">
            <SavedSearchesManager
              initialItems={recentSavedSearches}
              defaultPurpose={role === "TENANT" ? "rent" : "buy"}
            />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
