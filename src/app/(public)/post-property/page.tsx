import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Building2, CheckCircle2, Lock, PlusCircle, ShieldCheck } from "lucide-react";
import { PropertyPostingWizard } from "@/components/posting/property-posting-wizard";
import { PublicListingRequestForm } from "@/components/posting/public-listing-request-form";
import {
  EditorialBreadcrumbs,
  EditorialFaqAccordion,
} from "@/components/website/editorial-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { hasPermission } from "@/lib/auth/rbac";
import { getCurrentActor } from "@/lib/auth/session";
import { getAccountDestination } from "@/modules/auth/destination";
import { redirect } from "next/navigation";
import { isAdminActor, isPublicLaunchMode } from "@/lib/config/launch-mode";
import { isPublicWaitlistMode } from "@/lib/config/launch-mode";
import { prisma } from "@/lib/db/client";
import { getPropertyMediaStorageStatus } from "@/lib/property/media-storage";
import { getPublishedPostPropertyCmsConfig } from "@/modules/cms/service";
import { searchCities } from "@/modules/locations/service";
import {
  getPropertyPostingSettings,
  listAmenitiesCatalog,
} from "@/modules/properties/posting-service";
import { getActiveCategories } from "@/modules/taxonomy/service";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedPostPropertyCmsConfig();
  return {
    title: cms.seoTitle ?? cms.config.seoTitle,
    description: cms.seoDescription ?? cms.config.seoDescription,
  };
}

export default async function PostPropertyPage() {
  const [actor, cms, settings, categoriesRes, citiesRes, amenities] =
    await Promise.all([
      getCurrentActor(),
      getPublishedPostPropertyCmsConfig(),
      getPropertyPostingSettings(),
      getActiveCategories({ includeTypes: true }),
      searchCities("", { popularOnly: false, includeRegions: false, limit: 30 }),
      listAmenitiesCatalog(),
    ]);

  const storageStatus = getPropertyMediaStorageStatus();
  if(actor.isAuthenticated){const destination=await getAccountDestination(actor);if(destination.startsWith("/account/")||destination.startsWith("/broker/"))redirect(destination);}
  const hasAgencyPostingRole = actor.organizations.some(
    (org) => org.isActive && org.role !== "STAFF"
  );
  const canPost =
    actor.isAuthenticated &&
    actor.userId &&
    (hasPermission(actor, "property:create_draft") || hasAgencyPostingRole);

  let userContext: {
    fullName: string;
    activeRole: NonNullable<typeof actor.activeRole> | null;
    roles: typeof actor.roles;
    organizations: Array<{
      id: string;
      name: string;
      type: string;
      status: string;
      membershipRole?: string;
      members?: Array<{ userId: string; fullName: string }>;
    }>;
  } | null = null;

  if (canPost && actor.userId) {
    const user = await prisma.user.findUnique({
      where: { id: actor.userId },
      select: {
        fullName: true,
        memberships: {
          where: { status: "ACTIVE" },
          include: {
            organization: {
              select: {
                id: true,
                name: true,
                type: true,
                status: true,
                deletedAt: true,
                memberships: {
                  where: { status: "ACTIVE", role: { not: "STAFF" } },
                  select: {
                    userId: true,
                    user: { select: { fullName: true } },
                  },
                },
              },
            },
          },
        },
      },
    });
    if (user) {
      userContext = {
        fullName: user.fullName,
        activeRole: actor.activeRole ?? null,
        roles: actor.roles,
        organizations: user.memberships
          .filter((m) => m.organization.deletedAt === null && m.role !== "STAFF")
          .map((m) => ({
            id: m.organization.id,
            name: m.organization.name,
            type: m.organization.type,
            status: m.organization.status,
            membershipRole: m.role,
            members:
              m.role === "OWNER" || m.role === "ADMIN" || m.role === "MANAGER"
                ? m.organization.memberships.map((member) => ({
                    userId: member.userId,
                    fullName: member.user.fullName,
                  }))
                : undefined,
          })),
      };
    }
  }

  return (
    <div className="min-h-[65vh] bg-section pb-16">
      {/* Editorial Hero Header */}
      <section className="border-b border-border bg-surface py-8 sm:py-10 lg:py-12">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <EditorialBreadcrumbs
            items={[{ label: "List Your Property" }]}
            className="mb-5"
          />
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-3.5 lg:col-span-8">
              <span className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent-subtle px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{cms.config.pageEyebrow}</span>
              </span>
              <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                {cms.config.pageTitle}
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                {cms.config.pageSubtitle}
              </p>
              {settings.submissionGuidance ? (
                <p className="inline-flex items-center gap-2 rounded-xl border border-border bg-section px-3.5 py-2 text-xs font-medium text-muted-foreground">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  <span>{settings.submissionGuidance}</span>
                </p>
              ) : null}
            </div>

            {cms.config.bannerImageUrl ? (
              <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-border bg-surface-muted shadow-card lg:col-span-4">
                <Image
                  src={cms.config.bannerImageUrl}
                  alt={cms.config.bannerImageAlt || cms.config.pageTitle}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 35vw"
                  className="object-cover"
                />
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto mt-8 max-w-[1440px] space-y-10 px-4 sm:px-6 lg:px-8">
        {isPublicWaitlistMode() && !isAdminActor(actor) ? (
          <Card className="mx-auto max-w-3xl border-border bg-surface shadow-elevated">
            <CardContent className="space-y-4 p-6 sm:p-8">
              <Badge variant="warning" className="gap-2">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Listing actions are locked
              </Badge>
              <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
                You can view the marketplace while listings are paused.
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Property posting and listing requests are unavailable during the launch survey.
              </p>
              <Button asChild variant="accent" size="lg">
                <Link href="/?register=1">Register for launch updates</Link>
              </Button>
            </CardContent>
          </Card>
        ) : isPublicLaunchMode() ? (
          <>
            {isAdminActor(actor) ? (
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-accent-subtle/60 px-5 py-4 text-xs">
                <div className="flex items-center gap-2.5 text-foreground">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-accent" />
                  <span>
                    <strong>Super Admin Session Detected:</strong> You are viewing the public property listing request form. To create and publish a live listing directly, open the Admin Property Creator.
                  </span>
                </div>
                <Button asChild size="sm" variant="accent">
                  <Link href="/admin/properties/new">Open Admin Property Creator</Link>
                </Button>
              </div>
            ) : null}

            <PublicListingRequestForm
              cities={citiesRes.items.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))}
              propertyTypes={categoriesRes.items.flatMap((cat) =>
                (cat.propertyTypes ?? []).map((pt) => pt.name)
              )}
            />
          </>
        ) : !actor.isAuthenticated ? (
          <Card className="mx-auto max-w-3xl border-border bg-surface shadow-elevated">
            <CardContent className="grid grid-cols-1 items-center gap-6 p-6 sm:grid-cols-12 sm:p-8">
              <div className="space-y-3 sm:col-span-8">
                <div className="inline-flex items-center gap-2 rounded-full bg-accent-subtle px-3 py-1 text-xs font-semibold text-accent">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Authenticated Seller Account Required</span>
                </div>
                <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
                  Sign in or register as Broker or Self Owner
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Every listing on property25 is backed by an authenticated identity, moderation review, and privacy controls protecting your personal phone number and address.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Button asChild variant="default" size="lg">
                    <Link href="/login?redirectTo=%2Fpost-property">
                      Sign In to Continue
                    </Link>
                  </Button>
                  <Button asChild variant="accent" size="lg" className="gap-1.5">
                    <Link href="/register">
                      <PlusCircle className="h-4 w-4" aria-hidden="true" />
                      <span>Register Now</span>
                    </Link>
                  </Button>
                </div>
              </div>
              <div className="space-y-2 rounded-xl border border-border bg-surface-muted/40 p-4 text-xs text-muted-foreground sm:col-span-4">
                <p className="font-semibold text-foreground">What You Can List:</p>
                <ul className="space-y-1.5">
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-accent" />
                    <span>Flats, Villas &amp; Homes</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-accent" />
                    <span>Offices, Shops &amp; Warehouses</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-accent" />
                    <span>PG / Co-living &amp; Coworking</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-accent" />
                    <span>Residential &amp; Commercial Plots</span>
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        ) : !canPost || !userContext ? (
          <Card className="mx-auto max-w-2xl border-border bg-surface shadow-elevated">
            <CardContent className="space-y-4 p-6 sm:p-8">
              <Badge variant="warning">Listing access required</Badge>
              <h2 className="font-display text-xl font-bold text-foreground">
                Set up your listing account
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Your existing account is still available for browsing and enquiries. To list client properties, complete Broker onboarding. Contact support if you need an authorized account-type review for listing your own property.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button asChild variant="default">
                  <Link href="/broker/onboarding">Broker onboarding</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/dashboard">Back to Workspace</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <PropertyPostingWizard
            categories={categoriesRes.items}
            cities={citiesRes.items}
            amenities={amenities}
            limits={{
              ...settings,
              reReviewOnCriticalEdit: settings.reReviewOnCriticalEdit,
              allowedPurposes: settings.allowedPurposes,
            }}
            storageStatus={storageStatus}
            cmsConfig={cms.config}
            userContext={userContext}
          />
        )}

        {/* CMS Managed Property Posting FAQs */}
        {cms.faqs.length > 0 ? (
          <section className="mx-auto max-w-4xl space-y-5 pt-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
                Submission Clarity
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground">
                Property Listing &amp; Verification FAQs
              </h2>
            </div>
            <EditorialFaqAccordion
              items={cms.faqs.map((faq, idx) => ({
                id: `post-faq-${idx}`,
                question: faq.question,
                answer: faq.answer,
              }))}
            />
          </section>
        ) : null}
      </section>
    </div>
  );
}
