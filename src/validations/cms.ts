import { z } from "zod";

const safeHref = z.string().trim().min(1).max(500).refine(
  (value) => (value.startsWith("/") && !value.startsWith("//")) || /^https:\/\//i.test(value),
  "Links must be a local path or an HTTPS URL."
);

const safeImageUrl = z.string().trim().min(1).max(500).refine(
  (value) =>
    ((value.startsWith("/images/") || value.startsWith("/api/media/file/") || value.startsWith("/icon.svg")) &&
      !value.startsWith("//") &&
      !value.includes("..")) ||
    /^https:\/\//i.test(value),
  "Images must use an HTTPS URL or a verified local /images/ or /api/media/file/ path."
);

const sectionBase = {
  key: z.string().trim().min(1).max(80).regex(/^[a-z0-9][a-z0-9-_]*$/),
  heading: z.string().trim().max(180).optional().nullable(),
  sortOrder: z.number().int().min(0).max(500),
  isEnabled: z.boolean(),
  assetId: z.string().trim().min(1).max(120).optional().nullable(),
};

const sectionSchemas = [
  z.object({
    ...sectionBase,
    type: z.literal("HERO"),
    payload: z.object({
      eyebrow: z.string().trim().max(100).optional(),
      heading: z.string().trim().min(1).max(180),
      description: z.string().trim().max(1000),
      buttonLabel: z.string().trim().max(80).optional(),
      buttonHref: safeHref.optional(),
      imageUrl: safeImageUrl.optional(),
      imageAlt: z.string().trim().max(250).optional(),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("TEXT"),
    payload: z.object({
      body: z.string().trim().min(1).max(8000),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("CTA"),
    payload: z.object({
      description: z.string().trim().max(1000),
      buttonLabel: z.string().trim().min(1).max(80),
      buttonHref: safeHref,
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("FEATURE_GRID"),
    payload: z.object({
      items: z.array(z.object({
        title: z.string().trim().min(1).max(100),
        description: z.string().trim().max(500),
      }).strict()).min(1).max(12),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("FAQ"),
    payload: z.object({
      items: z.array(z.object({
        question: z.string().trim().min(1).max(240),
        answer: z.string().trim().min(1).max(3000),
      }).strict()).min(1).max(40),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("IMAGE"),
    payload: z.object({
      url: safeImageUrl,
      alt: z.string().trim().min(1).max(250),
      caption: z.string().trim().max(500).optional(),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("CATEGORY_SHOWCASE"),
    payload: z.object({
      eyebrow: z.string().trim().max(100).optional(),
      description: z.string().trim().max(500).optional(),
      cards: z.array(z.object({
        id: z.string().trim().min(1).max(80).regex(/^[a-z0-9][a-z0-9-_]*$/i),
        targetType: z.enum(["CATEGORY", "PROPERTY_TYPE"]),
        targetCode: z.string().trim().min(1).max(80).regex(/^[A-Z][A-Z0-9_]*$/),
        titleOverride: z.string().trim().max(100).optional().nullable(),
        subtitleOverride: z.string().trim().max(240).optional().nullable(),
        imageUrl: safeImageUrl.optional().nullable(),
        ctaLabel: z.string().trim().max(60).optional().nullable(),
        ctaHref: safeHref.optional().nullable(),
        displayOrder: z.number().int().min(0).max(500),
        isVisible: z.boolean().default(true),
      }).strict()).max(24),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("LOCATION_SHOWCASE"),
    payload: z.object({
      eyebrow: z.string().trim().max(100).optional(),
      description: z.string().trim().max(500).optional(),
      cards: z.array(z.object({
        id: z.string().trim().min(1).max(80).regex(/^[a-z0-9][a-z0-9-_]*$/i),
        targetType: z.enum(["CITY", "SEARCH_REGION"]),
        targetSlug: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
        titleOverride: z.string().trim().max(100).optional().nullable(),
        supportingText: z.string().trim().max(240).optional().nullable(),
        imageUrl: safeImageUrl.optional().nullable(),
        displayOrder: z.number().int().min(0).max(500),
        isVisible: z.boolean().default(true),
      }).strict()).max(24),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("CATEGORY_BROWSE_CONFIG"),
    payload: z.object({
      headingTemplate: z.string().trim().min(1).max(180),
      introText: z.string().trim().max(600),
      helpTitle: z.string().trim().max(140).optional().nullable(),
      helpBody: z.string().trim().max(2000).optional().nullable(),
      editorialBannerTitle: z.string().trim().max(140).optional().nullable(),
      editorialBannerBody: z.string().trim().max(500).optional().nullable(),
      editorialBannerHref: safeHref.optional().nullable(),
      editorialBannerCtaLabel: z.string().trim().max(60).optional().nullable(),
      showFieldReadinessPanel: z.boolean().default(true),
      showEditorialBanner: z.boolean().default(true),
      showHelpSection: z.boolean().default(true),
      categoryDescriptions: z.record(z.string().trim().max(80), z.string().trim().max(400)).optional(),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("SEARCH_PAGE_CONFIG"),
    payload: z.object({
      headingTemplate: z.string().trim().min(1).max(180),
      introText: z.string().trim().max(600),
      bannerImageUrl: safeImageUrl.optional().nullable(),
      bannerImageAlt: z.string().trim().max(220).optional().nullable(),
      helpTitle: z.string().trim().max(140).optional().nullable(),
      helpBody: z.string().trim().max(2000).optional().nullable(),
      emptyStateTitle: z.string().trim().max(160).optional().nullable(),
      emptyStateBody: z.string().trim().max(500).optional().nullable(),
      ctaTitle: z.string().trim().max(160).optional().nullable(),
      ctaBody: z.string().trim().max(500).optional().nullable(),
      ctaButtonLabel: z.string().trim().max(60).optional().nullable(),
      ctaButtonHref: safeHref.optional().nullable(),
      seoTitleTemplate: z.string().trim().max(180).optional().nullable(),
      seoDescriptionTemplate: z.string().trim().max(320).optional().nullable(),
      ogImageUrl: safeImageUrl.optional().nullable(),
      showBanner: z.boolean().default(true),
      showFieldReadinessPanel: z.boolean().default(true),
      showHelpSection: z.boolean().default(true),
      showCta: z.boolean().default(true),
      categoryDescriptions: z.record(z.string().trim().max(80), z.string().trim().max(400)).optional(),
      locationHeadings: z.record(
        z.string().trim().max(80),
        z.object({
          heading: z.string().trim().min(1).max(140),
          description: z.string().trim().max(400).optional(),
        }).strict()
      ).optional(),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("PROPERTY_DETAIL_CONFIG"),
    payload: z.object({
      layoutVariant: z.enum(["gallery-top", "classic", "split-hero"]).default("gallery-top"),
      sectionOrder: z.array(
        z.enum([
          "overview",
          "pricing",
          "specifications",
          "amenities",
          "floorPlans",
          "location",
          "related",
        ])
      ).min(1).max(7).default([
        "overview",
        "pricing",
        "specifications",
        "amenities",
        "floorPlans",
        "location",
        "related",
      ]),
      visibility: z.object({
        showGallery: z.boolean().default(true),
        showHighlights: z.boolean().default(true),
        showOverview: z.boolean().default(true),
        showPriceAreaBreakdown: z.boolean().default(true),
        showDynamicSpecifications: z.boolean().default(true),
        showAmenities: z.boolean().default(true),
        showFloorPlans: z.boolean().default(true),
        showLocationMap: z.boolean().default(true),
        showAdvertiserCard: z.boolean().default(true),
        showRelatedProperties: z.boolean().default(true),
        showComplianceDisclaimer: z.boolean().default(true),
        showFaqs: z.boolean().default(true),
      }).strict(),
      headings: z.object({
        highlightsHeading: z.string().trim().min(1).max(120),
        overviewHeading: z.string().trim().min(1).max(120),
        priceBreakdownHeading: z.string().trim().min(1).max(120),
        specificationsHeading: z.string().trim().min(1).max(120),
        amenitiesHeading: z.string().trim().min(1).max(120),
        floorPlansHeading: z.string().trim().min(1).max(120),
        locationHeading: z.string().trim().min(1).max(120),
        advertiserCardTitle: z.string().trim().min(1).max(120),
        relatedHeading: z.string().trim().min(1).max(120),
        relatedSubheading: z.string().trim().max(260).optional(),
      }).strict(),
      labels: z.object({
        verifiedBadgeText: z.string().trim().min(1).max(60),
        reraBadgePrefix: z.string().trim().min(1).max(40),
        saveButtonLabel: z.string().trim().min(1).max(40),
        shareButtonLabel: z.string().trim().min(1).max(40),
        reportButtonLabel: z.string().trim().min(1).max(40),
        contactCtaLabel: z.string().trim().min(1).max(60),
        siteVisitCtaLabel: z.string().trim().min(1).max(60),
        brochureCtaLabel: z.string().trim().min(1).max(60),
        enquiryPhaseNotice: z.string().trim().max(400),
        locationMapNotice: z.string().trim().max(400),
      }).strict(),
      mediaPolicy: z.object({
        enableLightbox: z.boolean().default(true),
        enableCategoryTabs: z.boolean().default(true),
        maxInitialGalleryThumbs: z.number().int().min(2).max(12).default(5),
        emptyMediaFallbackText: z.string().trim().min(1).max(200),
      }).strict(),
      relatedConfig: z.object({
        maxCards: z.number().int().min(2).max(8).default(4),
        emptyRelatedMessage: z.string().trim().min(1).max(260),
      }).strict(),
      complianceDisclaimer: z.string().trim().min(1).max(1500),
      seoTitleTemplate: z.string().trim().min(1).max(180),
      seoDescriptionTemplate: z.string().trim().min(1).max(320),
      defaultOgImageUrl: safeImageUrl.optional().nullable(),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("POST_PROPERTY_CONFIG"),
    payload: z.object({
      pageEyebrow: z.string().trim().min(1).max(100),
      pageTitle: z.string().trim().min(1).max(180),
      pageSubtitle: z.string().trim().min(1).max(500),
      bannerImageUrl: safeImageUrl.optional().nullable(),
      bannerImageAlt: z.string().trim().max(240).optional().nullable(),
      stepGuidance: z.record(
        z.enum([
          "purpose",
          "categoryType",
          "location",
          "specifications",
          "pricing",
          "amenities",
          "media",
          "descriptionAdvertiser",
          "reviewSubmit",
        ]),
        z.object({
          title: z.string().trim().min(1).max(120),
          subtitle: z.string().trim().min(1).max(300),
          helperTip: z.string().trim().max(240).optional(),
        }).strict()
      ),
      propertyTypeHints: z.record(z.string().trim().max(80), z.string().trim().max(400)),
      uploadGuidanceTitle: z.string().trim().min(1).max(120),
      uploadGuidanceBody: z.string().trim().min(1).max(600),
      submissionSuccessHeading: z.string().trim().min(1).max(140),
      submissionSuccessBody: z.string().trim().min(1).max(500),
      ctaButtonLabel: z.string().trim().min(1).max(60),
      seoTitle: z.string().trim().min(1).max(180),
      seoDescription: z.string().trim().min(1).max(320),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("OWNER_DASHBOARD_CONFIG"),
    payload: z.object({
      welcomeEyebrow: z.string().trim().min(1).max(100),
      welcomeHeading: z.string().trim().min(1).max(180),
      welcomeSubtitle: z.string().trim().min(1).max(500),
      onboardingTitle: z.string().trim().min(1).max(140),
      onboardingDescription: z.string().trim().min(1).max(600),
      onboardingCtaLabel: z.string().trim().min(1).max(80),
      emptyInventoryImageUrl: safeImageUrl.optional().nullable(),
      emptyInventoryImageAlt: z.string().trim().max(240).optional().nullable(),
      showAnalyticsCards: z.boolean(),
      showPerformanceWidget: z.boolean(),
      showEnquiryPreview: z.boolean(),
      showPendingActions: z.boolean(),
      quickActions: z
        .array(
          z
            .object({
              id: z.string().trim().min(1).max(60).regex(/^[a-z0-9][a-z0-9-]*$/i),
              label: z.string().trim().min(1).max(80),
              description: z.string().trim().min(1).max(200),
              href: safeHref,
              badge: z.string().trim().max(40).optional().nullable(),
            })
            .strict()
        )
        .min(1)
        .max(6),
      ownerTips: z
        .array(
          z
            .object({
              id: z.string().trim().min(1).max(60).regex(/^[a-z0-9][a-z0-9-]*$/i),
              title: z.string().trim().min(1).max(120),
              body: z.string().trim().min(1).max(400),
            })
            .strict()
        )
        .max(8),
      verificationNoticeTitle: z.string().trim().min(1).max(120),
      verificationNoticeBody: z.string().trim().min(1).max(500),
      analyticsDisclaimer: z.string().trim().min(1).max(400),
      enquiryFeatureNotice: z.string().trim().min(1).max(500),
      seoTitle: z.string().trim().min(1).max(180),
      seoDescription: z.string().trim().min(1).max(320),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("BROKER_DASHBOARD_CONFIG"),
    payload: z.object({
      welcomeEyebrow: z.string().trim().min(1).max(100),
      welcomeHeading: z.string().trim().min(1).max(180),
      welcomeSubtitle: z.string().trim().min(1).max(500),
      onboardingTitle: z.string().trim().min(1).max(140),
      onboardingDescription: z.string().trim().min(1).max(600),
      onboardingCtaLabel: z.string().trim().min(1).max(80),
      bannerImageUrl: safeImageUrl.optional().nullable(),
      bannerImageAlt: z.string().trim().max(240).optional().nullable(),
      inventoryTitle: z.string().trim().min(1).max(140),
      inventoryIntro: z.string().trim().min(1).max(400),
      inventoryEmptyHeading: z.string().trim().min(1).max(140),
      inventoryEmptyDescription: z.string().trim().min(1).max(500),
      agencyTitle: z.string().trim().min(1).max(140),
      agencyOnboardingDescription: z.string().trim().min(1).max(500),
      teamHeading: z.string().trim().min(1).max(140),
      invitationGuidance: z.string().trim().min(1).max(500),
      roleExplanationCopy: z.string().trim().min(1).max(500),
      crmHeading: z.string().trim().min(1).max(140),
      crmIntro: z.string().trim().min(1).max(500),
      crmEmptyTitle: z.string().trim().min(1).max(140),
      crmEmptyDescription: z.string().trim().min(1).max(500),
      analyticsHeading: z.string().trim().min(1).max(140),
      analyticsMetricsNote: z.string().trim().min(1).max(400),
      analyticsEmptyDescription: z.string().trim().min(1).max(400),
      profileGuidance: z.string().trim().min(1).max(400),
      settingsGuidance: z.string().trim().min(1).max(400),
      verificationNoticeTitle: z.string().trim().min(1).max(140),
      verificationNoticeBody: z.string().trim().min(1).max(500),
      showAnalyticsWidget: z.boolean(),
      showAssignedSection: z.boolean(),
      showAgencyActivity: z.boolean(),
      showCrmSection: z.boolean(),
      showVerificationBanner: z.boolean(),
      quickActions: z
        .array(
          z
            .object({
              id: z.string().trim().min(1).max(60).regex(/^[a-z0-9][a-z0-9-]*$/i),
              label: z.string().trim().min(1).max(80),
              description: z.string().trim().min(1).max(200),
              href: safeHref,
              badge: z.string().trim().max(40).optional().nullable(),
            })
            .strict()
        )
        .min(1)
        .max(6),
      seoTitle: z.string().trim().min(1).max(180),
      seoDescription: z.string().trim().min(1).max(320),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("CONTACT_ADVERTISER_CONFIG"),
    payload: z.object({
      modalHeading: z.string().trim().min(1).max(140),
      modalDescription: z.string().trim().min(1).max(400),
      callbackHeading: z.string().trim().min(1).max(140),
      visitHeading: z.string().trim().min(1).max(140),
      inputHelpText: z.string().trim().min(1).max(300),
      privacyGuidance: z.string().trim().min(1).max(500),
      consentLabel: z.string().trim().min(1).max(400),
      whatsappConsentLabel: z.string().trim().min(1).max(300),
      submitEnquiryCtaLabel: z.string().trim().min(1).max(60),
      submitCallbackCtaLabel: z.string().trim().min(1).max(60),
      submitVisitCtaLabel: z.string().trim().min(1).max(60),
      revealPhoneCtaLabel: z.string().trim().min(1).max(60),
      successHeading: z.string().trim().min(1).max(140),
      successBody: z.string().trim().min(1).max(400),
      visitSuccessHeading: z.string().trim().min(1).max(140),
      visitSuccessBody: z.string().trim().min(1).max(400),
      errorMessageFallback: z.string().trim().min(1).max(300),
      editorialImageUrl: safeImageUrl.optional().nullable(),
      editorialImageAlt: z.string().trim().max(220).optional().nullable(),
      seoTitle: z.string().trim().min(1).max(180),
      seoDescription: z.string().trim().min(1).max(320),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("CRM_PORTALS_CONFIG"),
    payload: z.object({
      buyerHeading: z.string().trim().min(1).max(140),
      buyerIntro: z.string().trim().min(1).max(400),
      buyerEmptyTitle: z.string().trim().min(1).max(140),
      buyerEmptyDescription: z.string().trim().min(1).max(400),
      buyerStatusHelpCopy: z.string().trim().min(1).max(500),
      ownerHeading: z.string().trim().min(1).max(140),
      ownerIntro: z.string().trim().min(1).max(400),
      ownerEmptyTitle: z.string().trim().min(1).max(140),
      ownerEmptyDescription: z.string().trim().min(1).max(400),
      brokerWelcomeHeading: z.string().trim().min(1).max(140),
      brokerCrmInstructions: z.string().trim().min(1).max(500),
      brokerEmptyDescription: z.string().trim().min(1).max(400),
      followUpGuidance: z.string().trim().min(1).max(400),
      siteVisitHeading: z.string().trim().min(1).max(140),
      siteVisitInstructions: z.string().trim().min(1).max(500),
      siteVisitConfirmationTemplate: z.string().trim().min(1).max(400),
      siteVisitCancellationGuidance: z.string().trim().min(1).max(400),
      statusExplanationCopy: z.string().trim().min(1).max(500),
      seoTitle: z.string().trim().min(1).max(180),
      seoDescription: z.string().trim().min(1).max(320),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("SPLIT_HERO"),
    payload: z.object({
      eyebrow: z.string().trim().max(100).optional(),
      heading: z.string().trim().min(1).max(180),
      description: z.string().trim().max(1200),
      primaryButtonLabel: z.string().trim().max(80).optional(),
      primaryButtonHref: safeHref.optional(),
      secondaryButtonLabel: z.string().trim().max(80).optional(),
      secondaryButtonHref: safeHref.optional(),
      imageUrl: safeImageUrl,
      imageAlt: z.string().trim().min(1).max(250),
      imagePosition: z.enum(["right", "left"]).default("right"),
      badges: z.array(z.string().trim().min(1).max(80)).max(6).optional(),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("TEXT_IMAGE"),
    payload: z.object({
      eyebrow: z.string().trim().max(100).optional(),
      body: z.string().trim().min(1).max(6000),
      bulletPoints: z.array(z.string().trim().min(1).max(300)).max(12).optional(),
      imageUrl: safeImageUrl,
      imageAlt: z.string().trim().min(1).max(250),
      imageCaption: z.string().trim().max(300).optional(),
      imagePosition: z.enum(["right", "left"]).default("right"),
      buttonLabel: z.string().trim().max(80).optional(),
      buttonHref: safeHref.optional(),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("PROCESS_STEPS"),
    payload: z.object({
      eyebrow: z.string().trim().max(100).optional(),
      description: z.string().trim().max(600).optional(),
      steps: z.array(z.object({
        stepNumber: z.number().int().min(1).max(20),
        title: z.string().trim().min(1).max(120),
        description: z.string().trim().min(1).max(600),
        badgeLabel: z.string().trim().max(60).optional(),
        ctaLabel: z.string().trim().max(60).optional(),
        ctaHref: safeHref.optional(),
      }).strict()).min(1).max(12),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("CALLOUT"),
    payload: z.object({
      tone: z.enum(["info", "accent", "warning", "compliance"]).default("info"),
      badgeLabel: z.string().trim().max(80).optional(),
      body: z.string().trim().min(1).max(2000),
      buttonLabel: z.string().trim().max(80).optional(),
      buttonHref: safeHref.optional(),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("IMAGE_GALLERY"),
    payload: z.object({
      description: z.string().trim().max(500).optional(),
      columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).default(3),
      items: z.array(z.object({
        url: safeImageUrl,
        alt: z.string().trim().min(1).max(250),
        caption: z.string().trim().max(240).optional(),
      }).strict()).min(1).max(12),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("VIDEO_SECTION"),
    payload: z.object({
      description: z.string().trim().max(600).optional(),
      posterImageUrl: safeImageUrl,
      posterAlt: z.string().trim().min(1).max(240),
      videoUrl: z.string().trim().max(500).refine(
        (v) =>
          v.startsWith("/images/") ||
          v.startsWith("/api/media/file/") ||
          /^https:\/\/res\.cloudinary\.com\//i.test(v) ||
          /^https:\/\/(www\.)?(youtube\.com|youtu\.be|player\.vimeo\.com)\//i.test(v),
        "Video URL must be an uploaded media file, Cloudinary video, or HTTPS YouTube/Vimeo link."
      ).optional(),
      caption: z.string().trim().max(300).optional(),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("ROLE_ECOSYSTEM"),
    payload: z.object({
      eyebrow: z.string().trim().max(100).optional(),
      description: z.string().trim().max(600).optional(),
      roles: z.array(z.object({
        roleKey: z.enum(["BUYER", "TENANT", "OWNER", "BROKER", "BUILDER"]),
        title: z.string().trim().min(1).max(100),
        subtitle: z.string().trim().max(160).optional(),
        description: z.string().trim().min(1).max(500),
        highlights: z.array(z.string().trim().min(1).max(160)).max(6),
        imageUrl: safeImageUrl.optional(),
        ctaLabel: z.string().trim().min(1).max(80),
        ctaHref: safeHref,
      }).strict()).min(1).max(6),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("EDITORIAL_HIGHLIGHTS"),
    payload: z.object({
      eyebrow: z.string().trim().max(100).optional(),
      description: z.string().trim().max(500).optional(),
      sourceType: z.enum(["BLOG", "GUIDE", "HELP"]).default("BLOG"),
      maxItems: z.number().int().min(1).max(9).default(3),
      ctaLabel: z.string().trim().max(80).optional(),
      ctaHref: safeHref.optional(),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("CONTACT_SUPPORT_CTA"),
    payload: z.object({
      eyebrow: z.string().trim().max(100).optional(),
      description: z.string().trim().min(1).max(600),
      primaryLabel: z.string().trim().min(1).max(80),
      primaryHref: safeHref,
      secondaryLabel: z.string().trim().max(80).optional(),
      secondaryHref: safeHref.optional(),
      supportNote: z.string().trim().max(300).optional(),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("LEGAL_DOCUMENT"),
    payload: z.object({
      documentVersion: z.string().trim().min(1).max(40),
      effectiveDate: z.string().trim().min(4).max(40),
      lastUpdatedDate: z.string().trim().min(4).max(40),
      reviewStatus: z.enum(["DRAFT_REQUIRES_LEGAL_REVIEW", "APPROVED"]).default("DRAFT_REQUIRES_LEGAL_REVIEW"),
      reviewNotice: z.string().trim().min(10).max(600),
      clauses: z.array(z.object({
        id: z.string().trim().min(1).max(60),
        title: z.string().trim().min(1).max(180),
        body: z.string().trim().min(1).max(5000),
      }).strict()).min(1).max(40),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("DIVIDER_SPACER"),
    payload: z.object({
      spacing: z.enum(["sm", "md", "lg"]).default("md"),
      showLine: z.boolean().default(true),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("NOTIFICATIONS_CONFIG"),
    payload: z.object({
      centerTitle: z.string().trim().min(2).max(120),
      centerSubtitle: z.string().trim().min(4).max(360),
      emptyStateTitle: z.string().trim().min(2).max(120),
      emptyStateBody: z.string().trim().min(4).max(360),
      preferencesIntro: z.string().trim().min(4).max(500),
      essentialNoticeText: z.string().trim().min(4).max(500),
      emailBrandHeaderTitle: z.string().trim().min(2).max(120),
      emailBrandPrimaryColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).default("#1e3a8a"),
      emailBrandFooterText: z.string().trim().min(4).max(500),
      emailSupportHref: safeHref.default("/support"),
      reminderGuidanceText: z.string().trim().min(4).max(500),
      securityGuidanceText: z.string().trim().min(4).max(500),
    }).strict(),
  }).strict(),
  z.object({
    ...sectionBase,
    type: z.literal("SEO_CONFIG"),
    payload: z.object({
      siteName: z.string().trim().min(2).max(80),
      defaultTitleTemplate: z.string().trim().min(4).max(180),
      defaultMetaDescription: z.string().trim().min(10).max(320),
      canonicalDomain: z.string().trim().url(),
      defaultOgImageUrl: safeImageUrl,
      propertyTitleTemplate: z.string().trim().min(4).max(200),
      propertyDescriptionTemplate: z.string().trim().min(10).max(360),
      categoryTitleTemplate: z.string().trim().min(4).max(200),
      categoryDescriptionTemplate: z.string().trim().min(10).max(360),
      cityTitleTemplate: z.string().trim().min(4).max(200),
      cityDescriptionTemplate: z.string().trim().min(10).max(360),
      allowSearchIndexing: z.boolean().default(true),
      noindexStagingAndDemo: z.boolean().default(true),
    }).strict(),
  }).strict(),
] as const;

const rawCmsSectionSchema = z.discriminatedUnion("type", sectionSchemas);

export const cmsSectionSchema = z.preprocess((value) => {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const {
      id: _id,
      pageId: _pageId,
      createdAt: _createdAt,
      updatedAt: _updatedAt,
      _id: _mongoId,
      __v: _mongoVersion,
      ...rest
    } = value as Record<string, unknown>;
    return rest;
  }
  return value;
}, rawCmsSectionSchema) as unknown as typeof rawCmsSectionSchema;
export type CmsSectionInput = z.infer<typeof rawCmsSectionSchema>;

export const RESERVED_CMS_PAGE_SLUGS = [
  "search",
  "admin",
  "api",
  "property",
  "properties",
  "post-property",
  "dashboard",
  "login",
  "register",
  "forgot-password",
  "reset-password",
  "verify-email",
  "dev-mail",
  "broker",
  "agency",
  "owner",
  "blog",
  "guides",
  "help",
  "faq",
  "support",
  "contact",
  "report-listing",
  "resources",
] as const;

export const cmsPageInputSchema = z.object({
  slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).refine((slug) => !(RESERVED_CMS_PAGE_SLUGS as readonly string[]).includes(slug), "This slug is reserved by the application."),
  title: z.string().trim().min(1).max(180),
  summary: z.string().trim().max(500).optional().nullable(),
  seoTitle: z.string().trim().max(180).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
  canonicalUrl: z.preprocess(
    (val) => (typeof val === "string" && val.trim() === "" ? null : val),
    z.string().url().startsWith("https://").optional().nullable()
  ),
  noIndex: z.boolean().default(false),
  sections: z.array(cmsSectionSchema).max(60),
}).strict().superRefine((page, context) => {
  const seen = new Set<string>();
  for (const section of page.sections) {
    if (seen.has(section.key)) {
      context.addIssue({ code: "custom", message: `Duplicate section key: ${section.key}`, path: ["sections"] });
    }
    seen.add(section.key);
  }
});
export type CmsPageInput = z.infer<typeof cmsPageInputSchema>;

export const cmsUpdatePageRequestSchema = z.object({
  expectedVersion: z.number().int().positive(),
  page: cmsPageInputSchema,
}).strict();

export const cmsPublishRequestSchema = z.object({
  expectedVersion: z.number().int().positive(),
}).strict();

export const cmsPageListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  query: z.string().trim().max(120).optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "UNPUBLISHED", "ARCHIVED"]).optional(),
});

export const cmsNavLinkSchema = z.object({
  id: z.string().trim().min(1).max(80).regex(/^[a-z0-9][a-z0-9-]*$/),
  label: z.string().trim().min(1).max(80),
  href: safeHref,
  enabled: z.boolean().default(true),
}).strict();

export const cmsNavigationSchema = z.discriminatedUnion("placement", [
  z.object({
    placement: z.literal("HEADER"),
    items: z.array(cmsNavLinkSchema).max(12),
  }).strict(),
  z.object({
    placement: z.literal("FOOTER"),
    columns: z.array(z.object({
      id: z.string().trim().min(1).max(80).regex(/^[a-z0-9][a-z0-9-]*$/),
      title: z.string().trim().min(1).max(80),
      links: z.array(cmsNavLinkSchema).max(30),
    }).strict()).max(12),
  }).strict(),
]);
export type CmsNavigationInput = z.infer<typeof cmsNavigationSchema>;

export const cmsSettingsSchema = z.object({
  siteName: z.string().trim().min(1).max(80),
  tagline: z.string().trim().max(160),
  footerDescription: z.string().trim().max(500),
  copyrightLabel: z.string().trim().max(120),
  defaultSeoTitle: z.string().trim().max(180),
  defaultSeoDescription: z.string().trim().max(320),
  ogImageUrl: z
    .union([
      safeImageUrl,
      z.literal("").transform(() => null),
    ])
    .optional()
    .nullable(),
  faviconUrl: z
    .union([
      z
        .string()
        .trim()
        .max(300)
        .refine(
          (val) =>
            (val.startsWith("/") && !val.startsWith("//") && !val.includes("..")) ||
            /^https:\/\//i.test(val),
          "Favicon URL must be a safe local path or HTTPS URL."
        ),
      z.literal("").transform(() => null),
    ])
    .optional()
    .nullable(),
}).strict();
export type CmsSettingsInput = z.infer<typeof cmsSettingsSchema>;

export const cmsVersionRequestSchema = z.object({
  expectedVersion: z.number().int().positive(),
}).strict();

export const cmsAuditQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  action: z.string().trim().max(100).optional(),
  entityType: z.string().trim().max(100).optional(),
  actorId: z.string().trim().max(100).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});
