import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Lock, ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { PropertyPostingWizard } from "@/components/posting/property-posting-wizard";
import { PublicListingRequestForm } from "@/components/posting/public-listing-request-form";
import { OwnerSlotNotice } from "@/components/owner/owner-overview-sections";
import { DEFAULT_POST_PROPERTY_FAQS } from "@/components/posting/post-property-faqs";
import {
  ListingProcessSteps,
  ListingRoleSelection,
  Offer25Presentation,
  PostPropertyHero,
  SupportedPropertyCategoriesStrip,
} from "@/components/posting/post-property-landing";
import {
  EditorialBreadcrumbs,
  EditorialFaqAccordion,
} from "@/components/website/editorial-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { hasPermission } from "@/lib/auth/rbac";
import { getCurrentActor } from "@/lib/auth/session";
import { getEarlyAccessCampaignConfig } from "@/lib/config/early-access";
import {
  isAdminActor,
  isPublicLaunchMode,
  isPublicWaitlistMode,
} from "@/lib/config/launch-mode";
import { prisma } from "@/lib/db/client";
import { getPropertyMediaStorageStatus } from "@/lib/property/media-storage";
import { getAccountDestination } from "@/modules/auth/destination";
import { getPublishedPostPropertyCmsConfig } from "@/modules/cms/service";
import { searchCities } from "@/modules/locations/service";
import {
  getPropertyPostingSettings,
  listAmenitiesCatalog,
} from "@/modules/properties/posting-service";
import { getOwnerListingSlot } from "@/modules/owner/workspace-state";
import { getActiveCategories } from "@/modules/taxonomy/service";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedPostPropertyCmsConfig();
  const rawTitle = cms.seoTitle ?? cms.config.seoTitle;
  return {
    title: rawTitle && /property25/i.test(rawTitle) ? { absolute: rawTitle } : rawTitle,
    description: cms.seoDescription ?? cms.config.seoDescription,
  };
}

export default async function PostPropertyPage() {
  const [actor, cms, settings, categoriesRes, citiesRes, amenities, earlyAccess] =
    await Promise.all([
      getCurrentActor(),
      getPublishedPostPropertyCmsConfig(),
      getPropertyPostingSettings(),
      getActiveCategories({ includeTypes: true }),
      searchCities("", { popularOnly: false, includeRegions: false, limit: 30 }),
      listAmenitiesCatalog(),
      getEarlyAccessCampaignConfig(),
    ]);

  const storageStatus = getPropertyMediaStorageStatus();
  if (actor.isAuthenticated) {
    const destination = await getAccountDestination(actor);
    if (destination.startsWith("/account/") || destination.startsWith("/broker/")) {
      redirect(destination);
    }
  }

  const hasAgencyPostingRole = actor.organizations.some(
    (org) => org.isActive && org.role !== "STAFF"
  );
  const canPost =
    actor.isAuthenticated &&
    Boolean(actor.userId) &&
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

  const showWizardDirectly =
    !isPublicWaitlistMode() &&
    !isPublicLaunchMode() &&
    actor.isAuthenticated &&
    Boolean(canPost && userContext);

  const ownerSlot = showWizardDirectly && actor.roles.includes("OWNER") ? await getOwnerListingSlot(actor) : null;

  const faqItems =
    cms.faqs.length > 0
      ? cms.faqs.map((faq, idx) => ({
          id: `post-faq-${idx}`,
          question: faq.question,
          answer: faq.answer,
        }))
      : DEFAULT_POST_PROPERTY_FAQS;

  return (
    <div className="min-h-[65vh] bg-section pb-16">
      {/* Compact Workspace Header when Authenticated Seller is Directly Inside the Wizard */}
      {showWizardDirectly ? (
        <section className="border-b border-border bg-surface py-5 sm:py-6">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <EditorialBreadcrumbs
              items={[{ label: "Post Property" }]}
              className="mb-3"
            />
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-primary">
                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{cms.config.pageEyebrow}</span>
                </span>
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  {cms.config.pageTitle}
                </h1>
              </div>
              {settings.submissionGuidance ? (
                <p className="inline-flex items-center gap-2 rounded-lg border border-border bg-warm/70 px-3 py-1.5 text-xs font-medium text-ink-slate">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span>{settings.submissionGuidance}</span>
                </p>
              ) : null}
            </div>
          </div>
        </section>
      ) : (
        <PostPropertyHero
          eyebrow={cms.config.pageEyebrow}
          title={cms.config.pageTitle}
          subtitle={cms.config.pageSubtitle}
          guidance={settings.submissionGuidance}
          bannerImageUrl={cms.config.bannerImageUrl}
          bannerImageAlt={cms.config.bannerImageAlt}
          isAuthenticated={actor.isAuthenticated}
          canPost={Boolean(canPost)}
        />
      )}

      {ownerSlot ? (
        <div className="mx-auto mt-6 max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <OwnerSlotNotice slot={ownerSlot} />
        </div>
      ) : null}

      {/* Main Route Body */}
      {isPublicWaitlistMode() && !isAdminActor(actor) ? (
        <section className="mx-auto mt-8 max-w-[1280px] px-4 sm:px-6 lg:px-8">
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
              <Button asChild variant="primary" size="lg">
                <Link href="/?register=1">Register for launch updates</Link>
              </Button>
            </CardContent>
          </Card>
        </section>
      ) : isPublicLaunchMode() ? (
        <section className="mx-auto mt-8 max-w-[1280px] space-y-8 px-4 sm:px-6 lg:px-8">
          {isAdminActor(actor) ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary-subtle/70 px-5 py-3.5 text-xs">
              <div className="flex items-center gap-2.5 text-foreground">
                <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  <strong>Super Admin Session Detected:</strong> You are viewing the public property listing request form. To create and publish a live listing directly, open the Admin Property Creator.
                </span>
              </div>
              <Button asChild size="sm" variant="primary">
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
        </section>
      ) : !actor.isAuthenticated ? (
        <>
          <ListingRoleSelection />
          <SupportedPropertyCategoriesStrip />
          <ListingProcessSteps />
          <Offer25Presentation
            enabled={earlyAccess.enabled}
            offerPrice={earlyAccess.offerPrice}
            headline={earlyAccess.headline}
            ctaText={earlyAccess.ctaText}
          />
        </>
      ) : !canPost || !userContext ? (
        <>
          <section className="mx-auto mt-8 max-w-[1280px] px-4 sm:px-6 lg:px-8">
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
                  <Button asChild variant="primary">
                    <Link href="/broker/onboarding">Broker onboarding</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/dashboard">Back to Workspace</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </section>
          <ListingProcessSteps />
        </>
      ) : (
        <section className="mx-auto mt-6 max-w-[1280px] px-4 sm:px-6 lg:px-8">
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
        </section>
      )}

      {/* Property Posting & Verification FAQs */}
      {faqItems.length > 0 ? (
        <section
          aria-labelledby="post-property-faqs-heading"
          className="mx-auto mt-10 max-w-[1280px] px-4 sm:px-6 lg:px-8"
        >
          <div className="mx-auto max-w-4xl space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                Submission Clarity
              </p>
              <h2
                id="post-property-faqs-heading"
                className="mt-1 font-display text-2xl font-extrabold tracking-tight text-foreground"
              >
                Property Listing &amp; Verification FAQs
              </h2>
            </div>
            <EditorialFaqAccordion items={faqItems} />
          </div>
        </section>
      ) : null}
    </div>
  );
}
