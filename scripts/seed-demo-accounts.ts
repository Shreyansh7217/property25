import { Prisma } from "../src/lib/db/types";
import { prisma } from "../src/lib/db/client";
import { createOpaqueToken, hashOpaqueToken, hashPassword } from "../src/lib/auth/crypto";

export const DEMO_PASSWORD = process.env.DEMO_ACCOUNT_PASSWORD || "BhumiSetu@2026";

const asJson = (value: unknown): Prisma.InputJsonValue =>
  JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;

async function ensureLocation(params: {
  slug: string;
  citySlug: string;
  cityFallback: string;
  stateFallback: string;
  localityName: string;
  subLocality?: string;
  pincode: string;
  latitude: number;
  longitude: number;
}) {
  const city = await prisma.city.findUnique({
    where: { slug: params.citySlug },
    include: { state: true, localities: true },
  });

  const matchedLocality =
    city?.localities.find(
      (loc) => loc.name.toLowerCase() === params.localityName.toLowerCase()
    ) ?? city?.localities[0];

  return prisma.location.upsert({
    where: { slug: params.slug },
    update: {
      city: city?.name ?? params.cityFallback,
      state: city?.state.name ?? params.stateFallback,
      locality: matchedLocality?.name ?? params.localityName,
      subLocality: params.subLocality ?? null,
      pincode: matchedLocality?.pincode ?? params.pincode,
      latitude: params.latitude,
      longitude: params.longitude,
      isPopular: true,
      cityRefId: city?.id ?? null,
      localityRefId: matchedLocality?.id ?? null,
    },
    create: {
      slug: params.slug,
      country: "IN",
      state: city?.state.name ?? params.stateFallback,
      city: city?.name ?? params.cityFallback,
      locality: matchedLocality?.name ?? params.localityName,
      subLocality: params.subLocality ?? null,
      pincode: matchedLocality?.pincode ?? params.pincode,
      latitude: params.latitude,
      longitude: params.longitude,
      isPopular: true,
      cityRefId: city?.id ?? null,
      localityRefId: matchedLocality?.id ?? null,
    },
  });
}

async function main() {
  console.info("Hashing demo password...");
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const now = new Date();

  // ---------------------------------------------------------------------------
  // 1. CREATE / UPSERT ALL DEMO USERS
  // ---------------------------------------------------------------------------

  // 1A. Super Admin
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@bhumisetu.in" },
    update: {
      fullName: "Siddharth Verma (Super Admin)",
      phone: "+919810010000",
      passwordHash,
      roles: ["BUYER", "ADMIN", "SUPER_ADMIN"],
      status: "ACTIVE",
      emailVerifiedAt: now,
      deletedAt: null,
    },
    create: {
      email: "admin@bhumisetu.in",
      phone: "+919810010000",
      fullName: "Siddharth Verma (Super Admin)",
      passwordHash,
      roles: ["BUYER", "ADMIN", "SUPER_ADMIN"],
      status: "ACTIVE",
      emailVerifiedAt: now,
    },
  });

  await prisma.userProfile.upsert({
    where: { userId: adminUser.id },
    update: { accountType: "BUYER", preferredCity: "Gurugram", termsAcceptedAt: now },
    create: { userId: adminUser.id, accountType: "BUYER", preferredCity: "Gurugram", termsAcceptedAt: now },
  });
  await prisma.userNotificationPreference.upsert({
    where: { userId: adminUser.id },
    update: {},
    create: { userId: adminUser.id },
  });
  for (const role of ["BUYER", "ADMIN", "SUPER_ADMIN"] as const) {
    await prisma.roleAssignment.upsert({
      where: { userId_role: { userId: adminUser.id, role } },
      update: { status: "ACTIVE", revokedAt: null },
      create: { userId: adminUser.id, role, status: "ACTIVE" },
    });
  }

  // 1B. Buyer
  const buyerUser = await prisma.user.upsert({
    where: { email: "buyer@bhumisetu.in" },
    update: {
      fullName: "Aarav Sharma (Demo Buyer)",
      phone: "+919810010001",
      passwordHash,
      roles: ["BUYER"],
      status: "ACTIVE",
      emailVerifiedAt: now,
      deletedAt: null,
    },
    create: {
      email: "buyer@bhumisetu.in",
      phone: "+919810010001",
      fullName: "Aarav Sharma (Demo Buyer)",
      passwordHash,
      roles: ["BUYER"],
      status: "ACTIVE",
      emailVerifiedAt: now,
    },
  });

  await prisma.userProfile.upsert({
    where: { userId: buyerUser.id },
    update: { accountType: "BUYER", preferredCity: "Gurugram", termsAcceptedAt: now },
    create: { userId: buyerUser.id, accountType: "BUYER", preferredCity: "Gurugram", termsAcceptedAt: now },
  });
  await prisma.userNotificationPreference.upsert({
    where: { userId: buyerUser.id },
    update: {},
    create: { userId: buyerUser.id },
  });
  await prisma.roleAssignment.upsert({
    where: { userId_role: { userId: buyerUser.id, role: "BUYER" } },
    update: { status: "ACTIVE", revokedAt: null },
    create: { userId: buyerUser.id, role: "BUYER", status: "ACTIVE" },
  });

  // 1C. Tenant
  const tenantUser = await prisma.user.upsert({
    where: { email: "tenant@bhumisetu.in" },
    update: {
      fullName: "Priya Nair (Demo Tenant)",
      phone: "+919810010002",
      passwordHash,
      roles: ["BUYER", "TENANT"],
      status: "ACTIVE",
      emailVerifiedAt: now,
      deletedAt: null,
    },
    create: {
      email: "tenant@bhumisetu.in",
      phone: "+919810010002",
      fullName: "Priya Nair (Demo Tenant)",
      passwordHash,
      roles: ["BUYER", "TENANT"],
      status: "ACTIVE",
      emailVerifiedAt: now,
    },
  });

  await prisma.userProfile.upsert({
    where: { userId: tenantUser.id },
    update: { accountType: "TENANT", preferredCity: "Bengaluru", termsAcceptedAt: now },
    create: { userId: tenantUser.id, accountType: "TENANT", preferredCity: "Bengaluru", termsAcceptedAt: now },
  });
  await prisma.userNotificationPreference.upsert({
    where: { userId: tenantUser.id },
    update: {},
    create: { userId: tenantUser.id },
  });
  for (const role of ["BUYER", "TENANT"] as const) {
    await prisma.roleAssignment.upsert({
      where: { userId_role: { userId: tenantUser.id, role } },
      update: { status: "ACTIVE", revokedAt: null },
      create: { userId: tenantUser.id, role, status: "ACTIVE" },
    });
  }

  // 1D. Owner
  const ownerUser = await prisma.user.upsert({
    where: { email: "owner@bhumisetu.in" },
    update: {
      fullName: "Rajesh Mehta (Demo Owner)",
      phone: "+919810010003",
      passwordHash,
      roles: ["BUYER", "OWNER"],
      status: "ACTIVE",
      emailVerifiedAt: now,
      deletedAt: null,
    },
    create: {
      email: "owner@bhumisetu.in",
      phone: "+919810010003",
      fullName: "Rajesh Mehta (Demo Owner)",
      passwordHash,
      roles: ["BUYER", "OWNER"],
      status: "ACTIVE",
      emailVerifiedAt: now,
    },
  });

  await prisma.userProfile.upsert({
    where: { userId: ownerUser.id },
    update: { accountType: "OWNER", preferredCity: "Gurugram", termsAcceptedAt: now },
    create: { userId: ownerUser.id, accountType: "OWNER", preferredCity: "Gurugram", termsAcceptedAt: now },
  });
  await prisma.ownerProfile.upsert({
    where: { userId: ownerUser.id },
    update: {
      preferredCity: "Gurugram",
      ownershipType: "FREEHOLD_INDIVIDUAL",
      publicIdentifier: "rajesh-mehta-owner",
      displayName: "Rajesh Mehta",
      bio: "Direct homeowner managing premium residential properties in Gurugram, South Delhi, and Bengaluru.",
      publicContactPreference: "ENQUIRY_AND_PHONE",
      showPublicProfile: true,
    },
    create: {
      userId: ownerUser.id,
      preferredCity: "Gurugram",
      ownershipType: "FREEHOLD_INDIVIDUAL",
      publicIdentifier: "rajesh-mehta-owner",
      displayName: "Rajesh Mehta",
      bio: "Direct homeowner managing premium residential properties in Gurugram, South Delhi, and Bengaluru.",
      publicContactPreference: "ENQUIRY_AND_PHONE",
      showPublicProfile: true,
    },
  });
  await prisma.userNotificationPreference.upsert({
    where: { userId: ownerUser.id },
    update: {},
    create: { userId: ownerUser.id },
  });
  for (const role of ["BUYER", "OWNER"] as const) {
    await prisma.roleAssignment.upsert({
      where: { userId_role: { userId: ownerUser.id, role } },
      update: { status: "ACTIVE", revokedAt: null },
      create: { userId: ownerUser.id, role, status: "ACTIVE" },
    });
  }

  // 1E. Verified Broker & Agency Owner
  const brokerUser = await prisma.user.upsert({
    where: { email: "broker@bhumisetu.in" },
    update: {
      fullName: "Vikram Malhotra (Demo Broker)",
      phone: "+919810010004",
      passwordHash,
      roles: ["BUYER", "BROKER", "AGENCY_ADMIN"],
      status: "ACTIVE",
      emailVerifiedAt: now,
      kycVerifiedAt: now,
      deletedAt: null,
    },
    create: {
      email: "broker@bhumisetu.in",
      phone: "+919810010004",
      fullName: "Vikram Malhotra (Demo Broker)",
      passwordHash,
      roles: ["BUYER", "BROKER", "AGENCY_ADMIN"],
      status: "ACTIVE",
      emailVerifiedAt: now,
      kycVerifiedAt: now,
    },
  });

  await prisma.userProfile.upsert({
    where: { userId: brokerUser.id },
    update: { accountType: "BROKER", preferredCity: "Mumbai", termsAcceptedAt: now },
    create: { userId: brokerUser.id, accountType: "BROKER", preferredCity: "Mumbai", termsAcceptedAt: now },
  });
  await prisma.brokerProfile.upsert({
    where: { userId: brokerUser.id },
    update: {
      agencyName: "Malhotra Prime Realty LLP",
      businessEmail: "desk@malhotraprimerealty.in",
      businessPhone: "+919810010004",
      city: "Mumbai",
      reraRegistrationNo: "A51900024810",
      displayName: "Vikram Malhotra",
      publicIdentifier: "vikram-malhotra-realty",
      bio: "RERA-certified luxury residential and Grade-A commercial real estate advisory across Mumbai, Gurugram, and Bengaluru.",
      operatingAreas: ["Worli", "Bandra West", "DLF Cyber City", "Golf Course Road"],
      publicContactPreference: "ENQUIRY_AND_PHONE",
      showPublicProfile: true,
      verifiedAt: now,
    },
    create: {
      userId: brokerUser.id,
      agencyName: "Malhotra Prime Realty LLP",
      businessEmail: "desk@malhotraprimerealty.in",
      businessPhone: "+919810010004",
      city: "Mumbai",
      reraRegistrationNo: "A51900024810",
      displayName: "Vikram Malhotra",
      publicIdentifier: "vikram-malhotra-realty",
      bio: "RERA-certified luxury residential and Grade-A commercial real estate advisory across Mumbai, Gurugram, and Bengaluru.",
      operatingAreas: ["Worli", "Bandra West", "DLF Cyber City", "Golf Course Road"],
      publicContactPreference: "ENQUIRY_AND_PHONE",
      showPublicProfile: true,
      verifiedAt: now,
    },
  });
  await prisma.businessVerification.upsert({
    where: { userId_type: { userId: brokerUser.id, type: "BROKER" } },
    update: {
      status: "VERIFIED",
      submittedAt: now,
      reviewedAt: now,
      reviewedById: adminUser.id,
      decisionReason: "RERA certificate A51900024810 and agency incorporation verified.",
      details: asJson({
        agencyName: "Malhotra Prime Realty LLP",
        businessEmail: "desk@malhotraprimerealty.in",
        businessPhone: "+919810010004",
        city: "Mumbai",
        reraRegistrationNo: "A51900024810",
      }),
    },
    create: {
      userId: brokerUser.id,
      type: "BROKER",
      status: "VERIFIED",
      submittedAt: now,
      reviewedAt: now,
      reviewedById: adminUser.id,
      decisionReason: "RERA certificate A51900024810 and agency incorporation verified.",
      details: asJson({
        agencyName: "Malhotra Prime Realty LLP",
        businessEmail: "desk@malhotraprimerealty.in",
        businessPhone: "+919810010004",
        city: "Mumbai",
        reraRegistrationNo: "A51900024810",
      }),
    },
  });
  await prisma.userNotificationPreference.upsert({
    where: { userId: brokerUser.id },
    update: {},
    create: { userId: brokerUser.id },
  });
  for (const role of ["BUYER", "BROKER", "AGENCY_ADMIN"] as const) {
    await prisma.roleAssignment.upsert({
      where: { userId_role: { userId: brokerUser.id, role } },
      update: { status: "ACTIVE", assignedById: adminUser.id, revokedAt: null },
      create: { userId: brokerUser.id, role, status: "ACTIVE", assignedById: adminUser.id },
    });
  }

  // 1F. Agency Team Agent (Member of Malhotra Prime Realty LLP)
  const agentUser = await prisma.user.upsert({
    where: { email: "agent@bhumisetu.in" },
    update: {
      fullName: "Rohan Kapoor (Agency Agent)",
      phone: "+919810010006",
      passwordHash,
      roles: ["BUYER", "BROKER"],
      status: "ACTIVE",
      emailVerifiedAt: now,
      kycVerifiedAt: now,
      deletedAt: null,
    },
    create: {
      email: "agent@bhumisetu.in",
      phone: "+919810010006",
      fullName: "Rohan Kapoor (Agency Agent)",
      passwordHash,
      roles: ["BUYER", "BROKER"],
      status: "ACTIVE",
      emailVerifiedAt: now,
      kycVerifiedAt: now,
    },
  });

  await prisma.userProfile.upsert({
    where: { userId: agentUser.id },
    update: { accountType: "BROKER", preferredCity: "Mumbai", termsAcceptedAt: now },
    create: { userId: agentUser.id, accountType: "BROKER", preferredCity: "Mumbai", termsAcceptedAt: now },
  });
  await prisma.brokerProfile.upsert({
    where: { userId: agentUser.id },
    update: {
      agencyName: "Malhotra Prime Realty LLP",
      businessEmail: "rohan@malhotraprimerealty.in",
      businessPhone: "+919810010006",
      city: "Mumbai",
      reraRegistrationNo: "A51900029912",
      displayName: "Rohan Kapoor",
      publicIdentifier: "rohan-kapoor-agent",
      bio: "Senior Luxury Residential Consultant at Malhotra Prime Realty LLP.",
      operatingAreas: ["Worli", "Lower Parel", "Bandra West"],
      showPublicProfile: true,
      verifiedAt: now,
    },
    create: {
      userId: agentUser.id,
      agencyName: "Malhotra Prime Realty LLP",
      businessEmail: "rohan@malhotraprimerealty.in",
      businessPhone: "+919810010006",
      city: "Mumbai",
      reraRegistrationNo: "A51900029912",
      displayName: "Rohan Kapoor",
      publicIdentifier: "rohan-kapoor-agent",
      bio: "Senior Luxury Residential Consultant at Malhotra Prime Realty LLP.",
      operatingAreas: ["Worli", "Lower Parel", "Bandra West"],
      showPublicProfile: true,
      verifiedAt: now,
    },
  });
  await prisma.businessVerification.upsert({
    where: { userId_type: { userId: agentUser.id, type: "BROKER" } },
    update: {
      status: "VERIFIED",
      submittedAt: now,
      reviewedAt: now,
      reviewedById: adminUser.id,
      decisionReason: "Verified agency team associate.",
    },
    create: {
      userId: agentUser.id,
      type: "BROKER",
      status: "VERIFIED",
      submittedAt: now,
      reviewedAt: now,
      reviewedById: adminUser.id,
      decisionReason: "Verified agency team associate.",
    },
  });
  await prisma.userNotificationPreference.upsert({
    where: { userId: agentUser.id },
    update: {},
    create: { userId: agentUser.id },
  });
  for (const role of ["BUYER", "BROKER"] as const) {
    await prisma.roleAssignment.upsert({
      where: { userId_role: { userId: agentUser.id, role } },
      update: { status: "ACTIVE", assignedById: adminUser.id, revokedAt: null },
      create: { userId: agentUser.id, role, status: "ACTIVE", assignedById: adminUser.id },
    });
  }

  // 1G. Verified Builder / Developer
  const builderUser = await prisma.user.upsert({
    where: { email: "builder@bhumisetu.in" },
    update: {
      fullName: "Ananya Singhania (Demo Builder)",
      phone: "+919810010005",
      passwordHash,
      roles: ["BUYER", "BUILDER"],
      status: "ACTIVE",
      emailVerifiedAt: now,
      kycVerifiedAt: now,
      deletedAt: null,
    },
    create: {
      email: "builder@bhumisetu.in",
      phone: "+919810010005",
      fullName: "Ananya Singhania (Demo Builder)",
      passwordHash,
      roles: ["BUYER", "BUILDER"],
      status: "ACTIVE",
      emailVerifiedAt: now,
      kycVerifiedAt: now,
    },
  });

  await prisma.userProfile.upsert({
    where: { userId: builderUser.id },
    update: { accountType: "BUILDER", preferredCity: "Bengaluru", termsAcceptedAt: now },
    create: { userId: builderUser.id, accountType: "BUILDER", preferredCity: "Bengaluru", termsAcceptedAt: now },
  });
  await prisma.builderProfile.upsert({
    where: { userId: builderUser.id },
    update: {
      companyName: "Singhania Skyline Developers",
      authorizedRepresentative: "Ananya Singhania",
      companyEmail: "sales@singhaniaskyline.in",
      contactPhone: "+919810010005",
      registeredBusinessName: "Singhania Skyline Developers Pvt. Ltd.",
      operatingCities: asJson(["Bengaluru", "Hyderabad", "Pune", "Gurugram"]),
      reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/240115/006512",
      verifiedAt: now,
    },
    create: {
      userId: builderUser.id,
      companyName: "Singhania Skyline Developers",
      authorizedRepresentative: "Ananya Singhania",
      companyEmail: "sales@singhaniaskyline.in",
      contactPhone: "+919810010005",
      registeredBusinessName: "Singhania Skyline Developers Pvt. Ltd.",
      operatingCities: asJson(["Bengaluru", "Hyderabad", "Pune", "Gurugram"]),
      reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/240115/006512",
      verifiedAt: now,
    },
  });
  await prisma.businessVerification.upsert({
    where: { userId_type: { userId: builderUser.id, type: "BUILDER" } },
    update: {
      status: "VERIFIED",
      submittedAt: now,
      reviewedAt: now,
      reviewedById: adminUser.id,
      decisionReason: "Corporate registration and RERA project credentials verified.",
      details: asJson({
        companyName: "Singhania Skyline Developers",
        authorizedRepresentative: "Ananya Singhania",
        companyEmail: "sales@singhaniaskyline.in",
        contactPhone: "+919810010005",
        registeredBusinessName: "Singhania Skyline Developers Pvt. Ltd.",
        operatingCities: ["Bengaluru", "Hyderabad", "Pune", "Gurugram"],
        reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/240115/006512",
      }),
    },
    create: {
      userId: builderUser.id,
      type: "BUILDER",
      status: "VERIFIED",
      submittedAt: now,
      reviewedAt: now,
      reviewedById: adminUser.id,
      decisionReason: "Corporate registration and RERA project credentials verified.",
      details: asJson({
        companyName: "Singhania Skyline Developers",
        authorizedRepresentative: "Ananya Singhania",
        companyEmail: "sales@singhaniaskyline.in",
        contactPhone: "+919810010005",
        registeredBusinessName: "Singhania Skyline Developers Pvt. Ltd.",
        operatingCities: ["Bengaluru", "Hyderabad", "Pune", "Gurugram"],
        reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/240115/006512",
      }),
    },
  });
  await prisma.userNotificationPreference.upsert({
    where: { userId: builderUser.id },
    update: {},
    create: { userId: builderUser.id },
  });
  for (const role of ["BUYER", "BUILDER"] as const) {
    await prisma.roleAssignment.upsert({
      where: { userId_role: { userId: builderUser.id, role } },
      update: { status: "ACTIVE", assignedById: adminUser.id, revokedAt: null },
      create: { userId: builderUser.id, role, status: "ACTIVE", assignedById: adminUser.id },
    });
  }

  // 1H. Pending Verification Broker (To inspect onboarding & Admin verification queue)
  const pendingBrokerUser = await prisma.user.upsert({
    where: { email: "pending.broker@bhumisetu.in" },
    update: {
      fullName: "Karan Desai (Pending Review Broker)",
      phone: "+919810010007",
      passwordHash,
      roles: ["BUYER"],
      status: "ACTIVE",
      emailVerifiedAt: now,
      deletedAt: null,
    },
    create: {
      email: "pending.broker@bhumisetu.in",
      phone: "+919810010007",
      fullName: "Karan Desai (Pending Review Broker)",
      passwordHash,
      roles: ["BUYER"],
      status: "ACTIVE",
      emailVerifiedAt: now,
    },
  });

  await prisma.userProfile.upsert({
    where: { userId: pendingBrokerUser.id },
    update: { accountType: "BROKER", preferredCity: "Pune", termsAcceptedAt: now },
    create: { userId: pendingBrokerUser.id, accountType: "BROKER", preferredCity: "Pune", termsAcceptedAt: now },
  });
  await prisma.brokerProfile.upsert({
    where: { userId: pendingBrokerUser.id },
    update: {
      agencyName: "Desai Crest Advisory",
      businessEmail: "karan@desaicrest.in",
      businessPhone: "+919810010007",
      city: "Pune",
      reraRegistrationNo: "A52100038104",
      displayName: "Karan Desai",
    },
    create: {
      userId: pendingBrokerUser.id,
      agencyName: "Desai Crest Advisory",
      businessEmail: "karan@desaicrest.in",
      businessPhone: "+919810010007",
      city: "Pune",
      reraRegistrationNo: "A52100038104",
      displayName: "Karan Desai",
    },
  });
  await prisma.businessVerification.upsert({
    where: { userId_type: { userId: pendingBrokerUser.id, type: "BROKER" } },
    update: {
      status: "PENDING_REVIEW",
      submittedAt: now,
      reviewedAt: null,
      reviewedById: null,
      details: asJson({
        agencyName: "Desai Crest Advisory",
        businessEmail: "karan@desaicrest.in",
        businessPhone: "+919810010007",
        city: "Pune",
        reraRegistrationNo: "A52100038104",
      }),
    },
    create: {
      userId: pendingBrokerUser.id,
      type: "BROKER",
      status: "PENDING_REVIEW",
      submittedAt: now,
      details: asJson({
        agencyName: "Desai Crest Advisory",
        businessEmail: "karan@desaicrest.in",
        businessPhone: "+919810010007",
        city: "Pune",
        reraRegistrationNo: "A52100038104",
      }),
    },
  });
  await prisma.userNotificationPreference.upsert({
    where: { userId: pendingBrokerUser.id },
    update: {},
    create: { userId: pendingBrokerUser.id },
  });
  await prisma.roleAssignment.upsert({
    where: { userId_role: { userId: pendingBrokerUser.id, role: "BUYER" } },
    update: { status: "ACTIVE", revokedAt: null },
    create: { userId: pendingBrokerUser.id, role: "BUYER", status: "ACTIVE" },
  });
  await prisma.roleAssignment.upsert({
    where: { userId_role: { userId: pendingBrokerUser.id, role: "BROKER" } },
    update: { status: "PENDING_REVIEW", revokedAt: null },
    create: { userId: pendingBrokerUser.id, role: "BROKER", status: "PENDING_REVIEW" },
  });

  // ---------------------------------------------------------------------------
  // 2. ORGANIZATIONS (BROKER AGENCY & BUILDER DEVELOPER)
  // ---------------------------------------------------------------------------
  const brokerAgency = await prisma.organization.upsert({
    where: { slug: "malhotra-prime-realty" },
    update: {
      name: "Malhotra Prime Realty LLP",
      publicIdentifier: "malhotra-prime-realty",
      legalName: "Malhotra Prime Realty Advisory LLP",
      type: "BROKER_AGENCY",
      status: "VERIFIED",
      description:
        "Institutional-grade real estate brokerage specializing in luxury residential apartments, sea-facing penthouses, and Grade-A corporate offices across Mumbai and Delhi NCR.",
      websiteUrl: "https://malhotraprimerealty.example.in",
      contactEmail: "desk@malhotraprimerealty.in",
      contactPhone: "+919810010004",
      reraRegistrationNo: "A51900024810",
      gstin: "27AABFM8421K1Z5",
      headquartersCity: "Mumbai",
      address: "Level 14, One Lodha Place, Lower Parel, Mumbai 400013",
      establishedYear: 2016,
      createdByUserId: brokerUser.id,
      reviewedById: adminUser.id,
      reviewedAt: now,
      verifiedAt: now,
      verificationReason: "Verified RERA brokerage registration and GST compliance.",
    },
    create: {
      name: "Malhotra Prime Realty LLP",
      slug: "malhotra-prime-realty",
      publicIdentifier: "malhotra-prime-realty",
      legalName: "Malhotra Prime Realty Advisory LLP",
      type: "BROKER_AGENCY",
      status: "VERIFIED",
      description:
        "Institutional-grade real estate brokerage specializing in luxury residential apartments, sea-facing penthouses, and Grade-A corporate offices across Mumbai and Delhi NCR.",
      websiteUrl: "https://malhotraprimerealty.example.in",
      contactEmail: "desk@malhotraprimerealty.in",
      contactPhone: "+919810010004",
      reraRegistrationNo: "A51900024810",
      gstin: "27AABFM8421K1Z5",
      headquartersCity: "Mumbai",
      address: "Level 14, One Lodha Place, Lower Parel, Mumbai 400013",
      establishedYear: 2016,
      createdByUserId: brokerUser.id,
      reviewedById: adminUser.id,
      reviewedAt: now,
      verifiedAt: now,
      verificationReason: "Verified RERA brokerage registration and GST compliance.",
    },
  });

  await prisma.organizationMembership.upsert({
    where: { userId_organizationId: { userId: brokerUser.id, organizationId: brokerAgency.id } },
    update: { role: "OWNER", status: "ACTIVE", title: "Managing Partner", reraAgentNo: "A51900024810", joinedAt: now },
    create: {
      userId: brokerUser.id,
      organizationId: brokerAgency.id,
      role: "OWNER",
      status: "ACTIVE",
      title: "Managing Partner",
      reraAgentNo: "A51900024810",
      joinedAt: now,
    },
  });

  await prisma.organizationMembership.upsert({
    where: { userId_organizationId: { userId: agentUser.id, organizationId: brokerAgency.id } },
    update: { role: "AGENT", status: "ACTIVE", title: "Senior Property Advisor", reraAgentNo: "A51900029912", joinedAt: now },
    create: {
      userId: agentUser.id,
      organizationId: brokerAgency.id,
      role: "AGENT",
      status: "ACTIVE",
      title: "Senior Property Advisor",
      reraAgentNo: "A51900029912",
      joinedAt: now,
    },
  });

  // Sample pending agency invitation
  const inviteTokenHash = hashOpaqueToken(createOpaqueToken());
  const existingInvites = await prisma.organizationInvitation.count({
    where: { organizationId: brokerAgency.id, inviteeEmail: "neha.kapoor@malhotraprimerealty.in" },
  });
  if (existingInvites === 0) {
    await prisma.organizationInvitation.create({
      data: {
        organizationId: brokerAgency.id,
        inviteeEmail: "neha.kapoor@malhotraprimerealty.in",
        invitedByUserId: brokerUser.id,
        intendedRole: "MANAGER",
        tokenHash: inviteTokenHash,
        expiresAt: new Date(Date.now() + 7 * 86400000),
        deliveryStatus: "dev_capture",
      },
    });
  }

  const builderOrg = await prisma.organization.upsert({
    where: { slug: "singhania-skyline-developers" },
    update: {
      name: "Singhania Skyline Developers",
      publicIdentifier: "singhania-skyline-developers",
      legalName: "Singhania Skyline Developers Pvt. Ltd.",
      type: "BUILDER_DEVELOPER",
      status: "VERIFIED",
      description:
        "Award-winning residential and mixed-use developer delivering sustainable luxury villas, gated communities, and high-rise landmarks across Bengaluru and Hyderabad.",
      websiteUrl: "https://singhaniaskyline.example.in",
      contactEmail: "sales@singhaniaskyline.in",
      contactPhone: "+919810010005",
      reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/240115/006512",
      headquartersCity: "Bengaluru",
      address: "Skyline House, Vittal Mallya Road, Bengaluru 560001",
      establishedYear: 2011,
      createdByUserId: builderUser.id,
      reviewedById: adminUser.id,
      reviewedAt: now,
      verifiedAt: now,
    },
    create: {
      name: "Singhania Skyline Developers",
      slug: "singhania-skyline-developers",
      publicIdentifier: "singhania-skyline-developers",
      legalName: "Singhania Skyline Developers Pvt. Ltd.",
      type: "BUILDER_DEVELOPER",
      status: "VERIFIED",
      description:
        "Award-winning residential and mixed-use developer delivering sustainable luxury villas, gated communities, and high-rise landmarks across Bengaluru and Hyderabad.",
      websiteUrl: "https://singhaniaskyline.example.in",
      contactEmail: "sales@singhaniaskyline.in",
      contactPhone: "+919810010005",
      reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/240115/006512",
      headquartersCity: "Bengaluru",
      address: "Skyline House, Vittal Mallya Road, Bengaluru 560001",
      establishedYear: 2011,
      createdByUserId: builderUser.id,
      reviewedById: adminUser.id,
      reviewedAt: now,
      verifiedAt: now,
    },
  });

  await prisma.organizationMembership.upsert({
    where: { userId_organizationId: { userId: builderUser.id, organizationId: builderOrg.id } },
    update: { role: "OWNER", status: "ACTIVE", title: "Director of Sales & Development", joinedAt: now },
    create: {
      userId: builderUser.id,
      organizationId: builderOrg.id,
      role: "OWNER",
      status: "ACTIVE",
      title: "Director of Sales & Development",
      joinedAt: now,
    },
  });

  // ---------------------------------------------------------------------------
  // 3. LOCATIONS & TAXONOMY LOOKUPS
  // ---------------------------------------------------------------------------
  const locGurugramGolf = await ensureLocation({
    slug: "golf-course-road-dlf-phase-5-gurugram",
    citySlug: "gurugram",
    cityFallback: "Gurugram",
    stateFallback: "Haryana",
    localityName: "Golf Course Road",
    subLocality: "DLF Phase 5",
    pincode: "122009",
    latitude: 28.4505,
    longitude: 77.0982,
  });

  const locGurugramCyber = await ensureLocation({
    slug: "dlf-cyber-city-phase-2-gurugram",
    citySlug: "gurugram",
    cityFallback: "Gurugram",
    stateFallback: "Haryana",
    localityName: "DLF Cyber City",
    subLocality: "Cyber Greens Tower B",
    pincode: "122002",
    latitude: 28.495,
    longitude: 77.0895,
  });

  const locBengaluruIndiranagar = await ensureLocation({
    slug: "indiranagar-100-feet-road-bengaluru",
    citySlug: "bengaluru",
    cityFallback: "Bengaluru",
    stateFallback: "Karnataka",
    localityName: "Indiranagar",
    subLocality: "HAL 2nd Stage",
    pincode: "560038",
    latitude: 12.9719,
    longitude: 77.6412,
  });

  const locBengaluruWhitefield = await ensureLocation({
    slug: "whitefield-itpl-corridor-bengaluru",
    citySlug: "bengaluru",
    cityFallback: "Bengaluru",
    stateFallback: "Karnataka",
    localityName: "Whitefield",
    subLocality: "ITPL Main Road",
    pincode: "560066",
    latitude: 12.9698,
    longitude: 77.75,
  });

  const locMumbaiWorli = await ensureLocation({
    slug: "worli-sea-face-mumbai",
    citySlug: "mumbai",
    cityFallback: "Mumbai",
    stateFallback: "Maharashtra",
    localityName: "Worli",
    subLocality: "Annie Besant Road",
    pincode: "400018",
    latitude: 19.0176,
    longitude: 72.815,
  });

  const locDelhiGk = await ensureLocation({
    slug: "greater-kailash-part-1-delhi",
    citySlug: "delhi",
    cityFallback: "Delhi",
    stateFallback: "Delhi",
    localityName: "Greater Kailash",
    subLocality: "GK-1 Block R",
    pincode: "110048",
    latitude: 28.5482,
    longitude: 77.2345,
  });

  const categories = await prisma.propertyCategoryDefinition.findMany();
  const catByCode = new Map(categories.map((c) => [c.code, c.id]));

  const propTypes = await prisma.propertyTypeDefinition.findMany();
  const typeByCode = new Map(propTypes.map((t) => [t.code, t.id]));

  const amenities = await prisma.propertyAmenity.findMany();
  const amenityConnect = amenities.slice(0, 6).map((a) => ({ id: a.id }));

  // ---------------------------------------------------------------------------
  // 4. BUILDER PROJECT, TOWERS & UNITS
  // ---------------------------------------------------------------------------
  const builderProject = await prisma.project.upsert({
    where: { slug: "singhania-horizon-greens-whitefield" },
    update: {
      name: "Singhania Horizon Greens",
      organizationId: builderOrg.id,
      locationId: locBengaluruWhitefield.id,
      status: "ACTIVE",
      possessionStatus: "READY_TO_MOVE",
      reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/240115/006512",
      description:
        "Low-density biophilic villa and residential enclave across 14 acres in Whitefield, featuring private garden courtyards, solar roofs, and a 35,000 sq.ft. clubhouse.",
      totalAreaAcres: 14.5,
      totalTowers: 3,
      totalUnits: 120,
      priceRangeMin: 16500000,
      priceRangeMax: 48000000,
      coverImageUrl: "/images/categories/independent-villas.jpg",
      isFeatured: true,
      isVerified: true,
    },
    create: {
      slug: "singhania-horizon-greens-whitefield",
      name: "Singhania Horizon Greens",
      organizationId: builderOrg.id,
      locationId: locBengaluruWhitefield.id,
      status: "ACTIVE",
      possessionStatus: "READY_TO_MOVE",
      reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/240115/006512",
      description:
        "Low-density biophilic villa and residential enclave across 14 acres in Whitefield, featuring private garden courtyards, solar roofs, and a 35,000 sq.ft. clubhouse.",
      totalAreaAcres: 14.5,
      totalTowers: 3,
      totalUnits: 120,
      priceRangeMin: 16500000,
      priceRangeMax: 48000000,
      coverImageUrl: "/images/categories/independent-villas.jpg",
      isFeatured: true,
      isVerified: true,
    },
  });

  // ---------------------------------------------------------------------------
  // 5. DEMO PROPERTIES (OWNER, BROKER, BUILDER)
  // ---------------------------------------------------------------------------
  const demoProperties = [
    // Owner Property 1: ACTIVE Sale in Gurugram
    {
      slug: "3-bhk-corner-residence-golf-course-road-gurugram",
      referenceCode: "BHM-OWN-101",
      title: "3 BHK Corner Residence Overlooking Golf Course Greens",
      description:
        "Sunlit 3 BHK corner apartment in DLF Phase 5 along Golf Course Road. Features double-glazed acoustic windows, Italian marble flooring in the living room, modular kitchen with built-in hob & chimney, two covered basement car parks, and unobstructed views of the central landscaped greens.",
      transactionType: "BUY" as const,
      category: "RESIDENTIAL" as const,
      propertyType: "APARTMENT" as const,
      status: "ACTIVE" as const,
      ownerId: ownerUser.id,
      listedById: ownerUser.id,
      organizationId: null,
      projectId: null,
      locationId: locGurugramGolf.id,
      categoryDefinitionId: catByCode.get("RESIDENTIAL") ?? null,
      propertyTypeDefinitionId: typeByCode.get("APARTMENT") ?? null,
      listingPurposeCode: "BUY",
      price: 24500000,
      pricePerSqft: 11807,
      maintenanceMonthly: 6500,
      isPriceNegotiable: true,
      bedrooms: 3,
      bathrooms: 3,
      balconies: 2,
      carpetAreaSqft: 1580,
      builtUpAreaSqft: 1850,
      superBuiltUpAreaSqft: 2075,
      floorNumber: 9,
      totalFloors: 22,
      coveredParkingCount: 2,
      openParkingCount: 0,
      furnishingStatus: "SEMI_FURNISHED" as const,
      facing: "NORTH_EAST" as const,
      possessionStatus: "READY_TO_MOVE" as const,
      propertyAgeYears: 2,
      isVerified: true,
      isFeatured: true,
      societyName: "The Crest Park Residences",
      publicLocationSummary: "DLF Phase 5, Golf Course Road, Gurugram",
      advertiserDisplayName: "Rajesh Mehta (Direct Owner)",
      highlightsText: [
        "Corner park-facing 3 BHK with 270-degree ventilation",
        "5 mins walk to Rapid Metro Sector 53-54 station",
        "2 dedicated covered basement parking bays included",
      ],
      viewsTotal: 184,
      uniqueViewsTotal: 142,
      images: [
        {
          url: "/images/categories/residential-apartments.jpg",
          altText: "The Crest Park Residences exterior facade",
          caption: "Tower Facade & Central Podium Greens",
          isPrimary: true,
        },
        {
          url: "/images/hero/luxury-living-interior.jpg",
          altText: "Sunlit living and dining area",
          caption: "Living & Dining Room with Balcony Deck",
          isPrimary: false,
        },
      ],
    },
    // Owner Property 2: ACTIVE Rental in Bengaluru
    {
      slug: "2-bhk-furnished-boutique-apartment-indiranagar-bengaluru",
      referenceCode: "BHM-OWN-102",
      title: "2 BHK Fully Furnished Boutique Apartment off 100 Feet Road",
      description:
        "Thoughtfully designed 2 BHK rental home in HAL 2nd Stage, Indiranagar. Fully furnished with solid teakwood furniture, split ACs in all rooms, high-speed fiber broadband setup, full power backup, and a serene tree-facing sit-out balcony.",
      transactionType: "RENT" as const,
      category: "RESIDENTIAL" as const,
      propertyType: "APARTMENT" as const,
      status: "ACTIVE" as const,
      ownerId: ownerUser.id,
      listedById: ownerUser.id,
      organizationId: null,
      projectId: null,
      locationId: locBengaluruIndiranagar.id,
      categoryDefinitionId: catByCode.get("RESIDENTIAL") ?? null,
      propertyTypeDefinitionId: typeByCode.get("APARTMENT") ?? null,
      listingPurposeCode: "RENT",
      price: 68000,
      pricePerSqft: 54,
      securityDeposit: 300000,
      maintenanceMonthly: 4200,
      isPriceNegotiable: true,
      bedrooms: 2,
      bathrooms: 2,
      balconies: 2,
      carpetAreaSqft: 1050,
      builtUpAreaSqft: 1180,
      superBuiltUpAreaSqft: 1260,
      floorNumber: 3,
      totalFloors: 4,
      coveredParkingCount: 1,
      openParkingCount: 0,
      furnishingStatus: "FULLY_FURNISHED" as const,
      facing: "EAST" as const,
      possessionStatus: "READY_TO_MOVE" as const,
      propertyAgeYears: 3,
      isVerified: true,
      isFeatured: false,
      societyName: "Elmwood Court Indiranagar",
      publicLocationSummary: "HAL 2nd Stage, Indiranagar, Bengaluru",
      priceFrequency: "MONTHLY",
      advertiserDisplayName: "Rajesh Mehta (Direct Owner)",
      highlightsText: [
        "Fully furnished move-in ready apartment near Indiranagar Metro",
        "Quiet tree-lined residential lane in HAL 2nd Stage",
        "Direct owner listing — zero brokerage",
      ],
      viewsTotal: 129,
      uniqueViewsTotal: 98,
      images: [
        {
          url: "/images/hero/luxury-living-interior.jpg",
          altText: "Furnished living room in Indiranagar apartment",
          caption: "Fully Furnished Living & Lounge Area",
          isPrimary: true,
        },
        {
          url: "/images/categories/residential-apartments.jpg",
          altText: "Apartment exterior in Indiranagar",
          caption: "Boutique Residential Complex",
          isPrimary: false,
        },
      ],
    },
    // Owner Property 3: PENDING_MODERATION in Delhi (for Owner pending queue & Admin moderation queue)
    {
      slug: "3-bhk-luxury-builder-floor-greater-kailash-delhi",
      referenceCode: "BHM-OWN-103",
      title: "3 BHK Luxury Independent Builder Floor with Private Terrace",
      description:
        "Brand-new stilt + 4 storey independent builder floor in Greater Kailash Part 1. Exclusive top floor with private landscaped terrace garden, Schindler private elevator access, VRV air-conditioning, and 2 dedicated stilt parking bays.",
      transactionType: "BUY" as const,
      category: "RESIDENTIAL" as const,
      propertyType: "BUILDER_FLOOR" as const,
      status: "PENDING_MODERATION" as const,
      ownerId: ownerUser.id,
      listedById: ownerUser.id,
      organizationId: null,
      projectId: null,
      locationId: locDelhiGk.id,
      categoryDefinitionId: catByCode.get("RESIDENTIAL") ?? null,
      propertyTypeDefinitionId: typeByCode.get("BUILDER_FLOOR") ?? null,
      listingPurposeCode: "BUY",
      price: 38500000,
      pricePerSqft: 14259,
      maintenanceMonthly: 4500,
      isPriceNegotiable: true,
      bedrooms: 3,
      bathrooms: 3,
      balconies: 2,
      carpetAreaSqft: 2150,
      builtUpAreaSqft: 2450,
      superBuiltUpAreaSqft: 2700,
      floorNumber: 4,
      totalFloors: 4,
      coveredParkingCount: 2,
      openParkingCount: 1,
      furnishingStatus: "SEMI_FURNISHED" as const,
      facing: "NORTH" as const,
      possessionStatus: "READY_TO_MOVE" as const,
      propertyAgeYears: 0,
      isVerified: false,
      isFeatured: false,
      societyName: "GK-1 R-Block Enclave",
      publicLocationSummary: "Greater Kailash Part 1, South Delhi",
      advertiserDisplayName: "Rajesh Mehta (Direct Owner)",
      highlightsText: [
        "Exclusive terrace rights with pergola & deck",
        "Private elevator opening into foyer",
      ],
      viewsTotal: 14,
      uniqueViewsTotal: 11,
      images: [
        {
          url: "/images/categories/builder-floors.jpg",
          altText: "Boutique builder floor facade in South Delhi",
          caption: "Front Elevation — GK-1 Builder Floor",
          isPrimary: true,
        },
      ],
    },
    // Broker Property 1: ACTIVE Luxury Residence in Mumbai (Assigned to Agency Agent)
    {
      slug: "4-bhk-sea-view-sky-residence-worli-mumbai",
      referenceCode: "BHM-BRK-201",
      title: "4 BHK Sea-View Sky Residence with Private Sun Deck in Worli",
      description:
        "Ultra-luxury 4 BHK sea-facing residence on a high floor in Worli, Mumbai. Offers panoramic Arabian Sea & Bandra-Worli Sea Link views, 12-foot floor-to-ceiling glazing, private elevator lobby, staff quarters, and 3 covered podium car parks.",
      transactionType: "BUY" as const,
      category: "RESIDENTIAL" as const,
      propertyType: "APARTMENT" as const,
      status: "ACTIVE" as const,
      ownerId: brokerUser.id,
      listedById: brokerUser.id,
      organizationId: brokerAgency.id,
      projectId: null,
      locationId: locMumbaiWorli.id,
      categoryDefinitionId: catByCode.get("RESIDENTIAL") ?? null,
      propertyTypeDefinitionId: typeByCode.get("APARTMENT") ?? null,
      listingPurposeCode: "BUY",
      price: 85000000,
      pricePerSqft: 26562,
      maintenanceMonthly: 18500,
      isPriceNegotiable: true,
      bedrooms: 4,
      bathrooms: 5,
      balconies: 3,
      carpetAreaSqft: 2480,
      builtUpAreaSqft: 2840,
      superBuiltUpAreaSqft: 3200,
      floorNumber: 38,
      totalFloors: 54,
      coveredParkingCount: 3,
      openParkingCount: 0,
      furnishingStatus: "SEMI_FURNISHED" as const,
      facing: "WEST" as const,
      possessionStatus: "READY_TO_MOVE" as const,
      propertyAgeYears: 1,
      reraRegistrationNo: "P51900018842",
      isVerified: true,
      isFeatured: true,
      isExclusive: true,
      societyName: "Oceanic Crest Worli",
      publicLocationSummary: "Annie Besant Road, Worli Sea Face, Mumbai",
      advertiserDisplayName: "Malhotra Prime Realty LLP",
      highlightsText: [
        "Unobstructed Arabian Sea & Sea Link views from 38th floor",
        "Private elevator foyer & 3 covered podium car parks",
        "RERA-verified luxury mandate by Malhotra Prime Realty LLP",
      ],
      viewsTotal: 312,
      uniqueViewsTotal: 245,
      images: [
        {
          url: "/images/cities/mumbai.jpg",
          altText: "Worli Sea Face skyline view",
          caption: "Arabian Sea & Skyline View from Residence Deck",
          isPrimary: true,
        },
        {
          url: "/images/hero/luxury-living-interior.jpg",
          altText: "Sea-facing living room interior",
          caption: "Grand Living Room & Sun Deck",
          isPrimary: false,
        },
      ],
    },
    // Broker Property 2: ACTIVE Commercial Office in Gurugram
    {
      slug: "grade-a-fitted-corporate-office-suite-cyber-city-gurugram",
      referenceCode: "BHM-BRK-202",
      title: "Grade-A Fitted Corporate Office Suite in DLF Cyber City",
      description:
        "Plug-and-play Grade-A commercial office space in DLF Cyber City, Gurugram. Configured with 48 ergonomic workstations, 2 glass executive cabins, a 14-seater boardroom, server room, dry pantry, and LEED Platinum central HVAC.",
      transactionType: "COMMERCIAL" as const,
      category: "COMMERCIAL" as const,
      propertyType: "COMMERCIAL_OFFICE" as const,
      status: "ACTIVE" as const,
      ownerId: brokerUser.id,
      listedById: brokerUser.id,
      organizationId: brokerAgency.id,
      projectId: null,
      locationId: locGurugramCyber.id,
      categoryDefinitionId: catByCode.get("COMMERCIAL") ?? null,
      propertyTypeDefinitionId:
        typeByCode.get("OFFICE_SPACE") ?? typeByCode.get("COMMERCIAL_OFFICE") ?? null,
      listingPurposeCode: "LEASE",
      price: 285000,
      pricePerSqft: 118,
      securityDeposit: 1710000,
      maintenanceMonthly: 24000,
      isPriceNegotiable: true,
      bedrooms: null,
      bathrooms: 2,
      balconies: 0,
      carpetAreaSqft: 1820,
      builtUpAreaSqft: 2100,
      superBuiltUpAreaSqft: 2400,
      floorNumber: 11,
      totalFloors: 18,
      coveredParkingCount: 4,
      openParkingCount: 0,
      furnishingStatus: "FULLY_FURNISHED" as const,
      facing: "NORTH_EAST" as const,
      possessionStatus: "READY_TO_MOVE" as const,
      propertyAgeYears: 3,
      isVerified: true,
      isFeatured: true,
      societyName: "Cyber Greens Corporate Park",
      publicLocationSummary: "DLF Cyber City Phase 2, NH-48, Gurugram",
      priceFrequency: "MONTHLY",
      advertiserDisplayName: "Malhotra Prime Realty LLP",
      highlightsText: [
        "48 workstations + 14-seater boardroom + 2 director cabins",
        "LEED Platinum tower with direct Cyber City Metro connectivity",
      ],
      viewsTotal: 196,
      uniqueViewsTotal: 151,
      images: [
        {
          url: "/images/categories/commercial-offices.jpg",
          altText: "Grade-A commercial office tower in Cyber City",
          caption: "Grade-A Corporate Office Tower",
          isPrimary: true,
        },
        {
          url: "/images/categories/coworking-spaces.jpg",
          altText: "Fitted office workstation floor",
          caption: "Fitted Workstation & Conference Layout",
          isPrimary: false,
        },
      ],
    },
    // Broker Property 3: ACTIVE Co-living / PG in Bengaluru
    {
      slug: "signature-executive-coliving-studio-whitefield-bengaluru",
      referenceCode: "BHM-BRK-203",
      title: "Signature Executive Co-living Studio near ITPL Whitefield",
      description:
        "Fully serviced private executive studio in a premium co-living residence near ITPL Whitefield. Includes ergonomic work desk, high-speed Wi-Fi, housekeeping, laundry lounge, community cafe, and biometric security.",
      transactionType: "PG" as const,
      category: "PG_COLIVING" as const,
      propertyType: "PG_ACCOMMODATION" as const,
      status: "ACTIVE" as const,
      ownerId: brokerUser.id,
      listedById: brokerUser.id,
      organizationId: brokerAgency.id,
      projectId: null,
      locationId: locBengaluruWhitefield.id,
      categoryDefinitionId: catByCode.get("PG_COLIVING") ?? null,
      propertyTypeDefinitionId:
        typeByCode.get("COLIVING_SPACE") ??
        typeByCode.get("UNISEX_PG") ??
        typeByCode.get("PG_ACCOMMODATION") ??
        null,
      listingPurposeCode: "RENT",
      price: 24000,
      pricePerSqft: 85,
      securityDeposit: 48000,
      maintenanceMonthly: 0,
      isPriceNegotiable: false,
      bedrooms: 1,
      bathrooms: 1,
      balconies: 1,
      carpetAreaSqft: 280,
      builtUpAreaSqft: 320,
      superBuiltUpAreaSqft: 340,
      floorNumber: 4,
      totalFloors: 7,
      coveredParkingCount: 1,
      openParkingCount: 0,
      furnishingStatus: "FULLY_FURNISHED" as const,
      facing: "EAST" as const,
      possessionStatus: "READY_TO_MOVE" as const,
      propertyAgeYears: 1,
      isVerified: true,
      isFeatured: false,
      societyName: "Aura Co-Living Whitefield",
      publicLocationSummary: "ITPL Main Road, Whitefield, Bengaluru",
      priceFrequency: "MONTHLY",
      advertiserDisplayName: "Malhotra Prime Realty LLP",
      highlightsText: [
        "All-inclusive studio with housekeeping & 200 Mbps fiber Wi-Fi",
        "800m from Pattandur Agrahara Metro & ITPL Tech Park",
      ],
      viewsTotal: 148,
      uniqueViewsTotal: 119,
      images: [
        {
          url: "/images/categories/pg-coliving.jpg",
          altText: "Executive co-living studio interior",
          caption: "Private Furnished Co-living Studio",
          isPrimary: true,
        },
      ],
    },
    // Builder Property 1: ACTIVE Luxury Villa in Bengaluru
    {
      slug: "4-bhk-contemporary-garden-villa-whitefield-bengaluru",
      referenceCode: "BHM-BLD-301",
      title: "4 BHK Contemporary Garden Villa at Singhania Horizon Greens",
      description:
        "Architect-designed 4 BHK independent triplex villa in Singhania Horizon Greens, Whitefield. Set on a private 2,400 sq.ft. plot with a double-height living room, private landscaped lawn, rooftop solar integration, home theater lounge, and EV-ready covered double garage.",
      transactionType: "BUY" as const,
      category: "RESIDENTIAL" as const,
      propertyType: "VILLA" as const,
      status: "ACTIVE" as const,
      ownerId: builderUser.id,
      listedById: builderUser.id,
      organizationId: builderOrg.id,
      projectId: builderProject.id,
      locationId: locBengaluruWhitefield.id,
      categoryDefinitionId: catByCode.get("RESIDENTIAL") ?? null,
      propertyTypeDefinitionId: typeByCode.get("VILLA") ?? null,
      listingPurposeCode: "BUY",
      price: 42000000,
      pricePerSqft: 12352,
      maintenanceMonthly: 8200,
      isPriceNegotiable: false,
      bedrooms: 4,
      bathrooms: 4,
      balconies: 3,
      carpetAreaSqft: 2750,
      builtUpAreaSqft: 3100,
      superBuiltUpAreaSqft: 3400,
      plotAreaSqft: 2400,
      floorNumber: null,
      totalFloors: 2,
      coveredParkingCount: 2,
      openParkingCount: 1,
      furnishingStatus: "SEMI_FURNISHED" as const,
      facing: "EAST" as const,
      possessionStatus: "READY_TO_MOVE" as const,
      propertyAgeYears: 0,
      reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/240115/006512",
      isVerified: true,
      isFeatured: true,
      societyName: "Singhania Horizon Greens",
      publicLocationSummary: "ITPL Main Road, Whitefield, Bengaluru",
      advertiserDisplayName: "Singhania Skyline Developers",
      highlightsText: [
        "Direct developer inventory in RERA-approved 14.5-acre villa enclave",
        "Private landscaped lawn, double-height living area & EV charging",
      ],
      viewsTotal: 275,
      uniqueViewsTotal: 214,
      images: [
        {
          url: "/images/categories/independent-villas.jpg",
          altText: "Singhania Horizon Greens luxury villa exterior",
          caption: "4 BHK Garden Villa Exterior & Lawn",
          isPrimary: true,
        },
        {
          url: "/images/hero/luxury-living-interior.jpg",
          altText: "Villa double-height living room",
          caption: "Sunlit Double-Height Living & Courtyard View",
          isPrimary: false,
        },
      ],
    },
    // Builder Property 2: ACTIVE Residential Plot in Bengaluru
    {
      slug: "east-facing-corner-villa-plot-whitefield-bengaluru",
      referenceCode: "BHM-BLD-302",
      title: "East-Facing Corner Villa Plot in Gated Township (2,400 sq.ft.)",
      description:
        "BMRDA & RERA-approved 40x60 ft (2,400 sq.ft.) east-facing corner residential plot inside Singhania Horizon Greens Phase 2. Underground power, fiber ducting, rainwater harvesting, 40-feet wide tree-lined avenues, and full clubhouse membership included.",
      transactionType: "PLOT" as const,
      category: "PLOT_LAND" as const,
      propertyType: "RESIDENTIAL_PLOT" as const,
      status: "ACTIVE" as const,
      ownerId: builderUser.id,
      listedById: builderUser.id,
      organizationId: builderOrg.id,
      projectId: builderProject.id,
      locationId: locBengaluruWhitefield.id,
      categoryDefinitionId: catByCode.get("LAND_PLOTS") ?? null,
      propertyTypeDefinitionId: typeByCode.get("RESIDENTIAL_PLOT") ?? null,
      listingPurposeCode: "BUY",
      price: 16500000,
      pricePerSqft: 6875,
      maintenanceMonthly: 2500,
      isPriceNegotiable: true,
      bedrooms: null,
      bathrooms: null,
      balconies: null,
      carpetAreaSqft: null,
      builtUpAreaSqft: null,
      superBuiltUpAreaSqft: null,
      plotAreaSqft: 2400,
      floorNumber: null,
      totalFloors: null,
      coveredParkingCount: 0,
      openParkingCount: 2,
      furnishingStatus: null,
      facing: "EAST" as const,
      possessionStatus: "READY_TO_MOVE" as const,
      propertyAgeYears: 0,
      reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/240115/006512",
      isVerified: true,
      isFeatured: false,
      societyName: "Singhania Horizon Greens Phase 2",
      publicLocationSummary: "Whitefield Extension, Bengaluru",
      advertiserDisplayName: "Singhania Skyline Developers",
      highlightsText: [
        "Clear-title RERA-registered 40x60 corner villa plot",
        "Underground utilities & immediate registration readiness",
      ],
      viewsTotal: 164,
      uniqueViewsTotal: 132,
      images: [
        {
          url: "/images/categories/land-plots.jpg",
          altText: "Master-planned gated residential plotted development",
          caption: "Plotted Development Aerial Layout & Avenues",
          isPrimary: true,
        },
      ],
    },
  ];

  const createdProperties = new Map<string, { id: string; slug: string; title: string }>();

  for (const prop of demoProperties) {
    const { images, ...propData } = prop;
    const publishedAt = propData.status === "ACTIVE" ? now : null;
    const submittedAt = now;

    const upserted = await prisma.property.upsert({
      where: { slug: propData.slug },
      update: {
        ...propData,
        publishedAt,
        submittedAt,
        deletedAt: null,
      },
      create: {
        ...propData,
        publishedAt,
        submittedAt,
        amenities: { connect: amenityConnect },
      },
    });

    createdProperties.set(propData.referenceCode, {
      id: upserted.id,
      slug: upserted.slug,
      title: upserted.title,
    });

    await prisma.propertyMedia.deleteMany({ where: { propertyId: upserted.id } });
    for (let i = 0; i < images.length; i++) {
      const img = images[i]!;
      await prisma.propertyMedia.create({
        data: {
          propertyId: upserted.id,
          url: img.url,
          altText: img.altText,
          caption: img.caption,
          mediaType: "IMAGE",
          sortOrder: i,
          isPrimary: img.isPrimary,
          moderationStatus: "APPROVED",
        },
      });
    }

    // Seed last 10 days of daily analytics so Owner & Broker analytics charts look alive
    for (let dayOffset = 9; dayOffset >= 0; dayOffset--) {
      const dateUtc = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - dayOffset)
      );
      const viewsCount = Math.max(2, Math.round(propData.viewsTotal / 12) + ((dayOffset * 3) % 7));
      const uniqueViewsCount = Math.max(1, viewsCount - 2);
      await prisma.propertyAnalyticsDaily.upsert({
        where: { propertyId_date: { propertyId: upserted.id, date: dateUtc } },
        update: { viewsCount, uniqueViewsCount },
        create: { propertyId: upserted.id, date: dateUtc, viewsCount, uniqueViewsCount },
      });
    }
  }

  // Assign Broker Property 1 to Agency Agent (Rohan Kapoor)
  const brokerProp1 = createdProperties.get("BHM-BRK-201")!;
  const existingAssignment = await prisma.propertyAssignment.findFirst({
    where: {
      propertyId: brokerProp1.id,
      organizationId: brokerAgency.id,
      assignedToUserId: agentUser.id,
      isActive: true,
    },
  });
  if (!existingAssignment) {
    await prisma.propertyAssignment.create({
      data: {
        propertyId: brokerProp1.id,
        organizationId: brokerAgency.id,
        assignedToUserId: agentUser.id,
        assignedByUserId: brokerUser.id,
        isActive: true,
        note: "Primary luxury mandate assigned to Rohan for client walkthroughs.",
      },
    });
  }

  // ---------------------------------------------------------------------------
  // 6. SAVED PROPERTIES & SAVED SEARCHES (BUYER & TENANT)
  // ---------------------------------------------------------------------------
  const ownerProp1 = createdProperties.get("BHM-OWN-101")!;
  const ownerProp2 = createdProperties.get("BHM-OWN-102")!;
  const brokerProp3 = createdProperties.get("BHM-BRK-203")!;
  const builderProp1 = createdProperties.get("BHM-BLD-301")!;

  for (const item of [
    { userId: buyerUser.id, propertyId: ownerProp1.id, notes: "Top choice for Gurugram move — close to metro." },
    { userId: buyerUser.id, propertyId: brokerProp1.id, notes: "Shortlisted for Mumbai family investment." },
    { userId: buyerUser.id, propertyId: builderProp1.id, notes: "Love the triplex garden layout in Whitefield." },
    { userId: tenantUser.id, propertyId: ownerProp2.id, notes: "Fully furnished 2 BHK in Indiranagar — direct owner." },
    { userId: tenantUser.id, propertyId: brokerProp3.id, notes: "Co-living backup near ITPL office." },
  ]) {
    await prisma.savedProperty.upsert({
      where: { userId_propertyId: { userId: item.userId, propertyId: item.propertyId } },
      update: { notes: item.notes },
      create: item,
    });
  }

  await prisma.savedSearch.deleteMany({
    where: { userId: { in: [buyerUser.id, tenantUser.id] } },
  });
  await prisma.savedSearch.createMany({
    data: [
      {
        userId: buyerUser.id,
        name: "3 BHK Apartments in Gurugram under ₹3 Cr",
        transactionType: "BUY",
        purposeCode: "BUY",
        categorySlug: "residential",
        propertyTypeSlug: "apartment",
        locationSlug: "gurugram",
        serializedQuery: "purpose=buy&category=residential&city=gurugram&bedrooms=3",
        filters: asJson({ city: "gurugram", bedrooms: 3, maxPrice: 30000000 }),
        alertFrequency: "DAILY",
        isActive: true,
      },
      {
        userId: buyerUser.id,
        name: "Ready-to-Move Villas in Whitefield Bengaluru",
        transactionType: "BUY",
        purposeCode: "BUY",
        categorySlug: "residential",
        propertyTypeSlug: "villa",
        locationSlug: "bengaluru",
        serializedQuery: "purpose=buy&category=residential&type=villa&city=bengaluru",
        filters: asJson({ city: "bengaluru", propertyType: "villa" }),
        alertFrequency: "WEEKLY",
        isActive: true,
      },
      {
        userId: tenantUser.id,
        name: "Furnished 2 BHK Rentals in Indiranagar",
        transactionType: "RENT",
        purposeCode: "RENT",
        categorySlug: "residential",
        propertyTypeSlug: "apartment",
        locationSlug: "bengaluru",
        serializedQuery: "purpose=rent&category=residential&city=bengaluru&bedrooms=2",
        filters: asJson({ city: "bengaluru", bedrooms: 2, furnishingStatus: "FULLY_FURNISHED" }),
        alertFrequency: "INSTANT",
        isActive: true,
      },
      {
        userId: tenantUser.id,
        name: "Executive Co-living & PG in Whitefield",
        transactionType: "PG",
        purposeCode: "RENT",
        categorySlug: "pg-coliving",
        locationSlug: "bengaluru",
        serializedQuery: "purpose=rent&category=pg-coliving&city=bengaluru",
        filters: asJson({ city: "bengaluru", category: "pg-coliving" }),
        alertFrequency: "DAILY",
        isActive: true,
      },
    ],
  });

  // ---------------------------------------------------------------------------
  // 7. ENQUIRIES, CRM LEADS, NOTES, FOLLOW-UPS & SITE VISITS
  // ---------------------------------------------------------------------------
  const tomorrow = new Date(Date.now() + 24 * 3600 * 1000);
  const twoDaysLater = new Date(Date.now() + 48 * 3600 * 1000);

  // Enquiry 1: Buyer -> Owner Property 1 (Gurugram 3 BHK)
  const enq1 = await prisma.enquiry.upsert({
    where: { idempotencyKey: "demo-enq-buyer-owner-101" },
    update: {
      status: "SITE_VISIT_SCHEDULED",
      respondedAt: now,
    },
    create: {
      idempotencyKey: "demo-enq-buyer-owner-101",
      propertyId: ownerProp1.id,
      senderId: buyerUser.id,
      recipientUserId: ownerUser.id,
      guestName: buyerUser.fullName,
      guestEmail: buyerUser.email,
      guestPhone: buyerUser.phone!,
      message:
        "Hello Rajesh ji, I am interested in your 3 BHK Corner Residence in DLF Phase 5. We have pre-approved home loan sanction and would like to visit this weekend.",
      intent: "SITE_VISIT_REQUEST",
      status: "SITE_VISIT_SCHEDULED",
      preferredContactMethod: "PHONE",
      preferredCallbackTime: "Evening (5 PM – 8 PM)",
      consentAccepted: true,
      consentVersion: "v1.0",
      whatsappOptIn: true,
      budgetMinInr: BigInt(22000000),
      budgetMaxInr: BigInt(25000000),
      timelineNote: "Immediate purchase within 30 days",
      source: "PROPERTY_DETAIL",
      respondedAt: now,
    },
  });

  const lead1 = await prisma.lead.upsert({
    where: { enquiryId: enq1.id },
    update: {
      status: "SITE_VISIT_SCHEDULED",
      priority: "HOT",
      nextFollowUpAt: tomorrow,
    },
    create: {
      enquiryId: enq1.id,
      propertyId: ownerProp1.id,
      advertiserUserId: ownerUser.id,
      status: "SITE_VISIT_SCHEDULED",
      priority: "HOT",
      source: "PROPERTY_DETAIL",
      qualificationNote: "Pre-approved HDFC loan; looking for immediate possession in DLF Phase 5.",
      budgetNote: "₹2.20 Cr – ₹2.50 Cr",
      preferredLocality: "Golf Course Road, Gurugram",
      timelineNote: "Within 30 days",
      financingStatus: "PRE_APPROVED_LOAN",
      nextFollowUpAt: tomorrow,
    },
  });

  const existingVisit1 = await prisma.siteVisit.count({ where: { enquiryId: enq1.id } });
  if (existingVisit1 === 0) {
    await prisma.siteVisit.create({
      data: {
        propertyId: ownerProp1.id,
        enquiryId: enq1.id,
        leadId: lead1.id,
        visitorId: buyerUser.id,
        assignedAgentId: ownerUser.id,
        respondedById: ownerUser.id,
        guestName: buyerUser.fullName,
        guestEmail: buyerUser.email,
        guestPhone: buyerUser.phone,
        scheduledAt: tomorrow,
        scheduledEndAt: new Date(tomorrow.getTime() + 3600 * 1000),
        requestedWindow: "11:00 AM - 12:00 PM IST",
        status: "CONFIRMED",
        visitorNotes: "Will arrive with family; please share gate pass details for The Crest Park.",
        agentNotes: "Confirmed for 11 AM. Security gate pass will be shared 1 hour prior.",
        respondedAt: now,
      },
    });
  }

  // Enquiry 2: Tenant -> Owner Property 2 (Bengaluru 2 BHK Rental)
  const enq2 = await prisma.enquiry.upsert({
    where: { idempotencyKey: "demo-enq-tenant-owner-102" },
    update: { status: "QUALIFIED", respondedAt: now },
    create: {
      idempotencyKey: "demo-enq-tenant-owner-102",
      propertyId: ownerProp2.id,
      senderId: tenantUser.id,
      recipientUserId: ownerUser.id,
      guestName: tenantUser.fullName,
      guestEmail: tenantUser.email,
      guestPhone: tenantUser.phone!,
      message:
        "Hi Rajesh, I work as a Product Designer near Indiranagar 100 Ft Road and would love to lease your 2 BHK apartment starting 1st of next month.",
      intent: "RENT_ENQUIRY",
      status: "QUALIFIED",
      preferredContactMethod: "WHATSAPP",
      consentAccepted: true,
      consentVersion: "v1.0",
      whatsappOptIn: true,
      budgetMinInr: BigInt(60000),
      budgetMaxInr: BigInt(70000),
      timelineNote: "Move-in 1st of next month",
      source: "PROPERTY_DETAIL",
      respondedAt: now,
    },
  });

  await prisma.lead.upsert({
    where: { enquiryId: enq2.id },
    update: { status: "QUALIFIED", priority: "HOT" },
    create: {
      enquiryId: enq2.id,
      propertyId: ownerProp2.id,
      advertiserUserId: ownerUser.id,
      status: "QUALIFIED",
      priority: "HOT",
      source: "PROPERTY_DETAIL",
      qualificationNote: "Corporate professional; 11-month standard lease agreement requested.",
      budgetNote: "₹65,000 – ₹68,000/month",
      preferredLocality: "Indiranagar, Bengaluru",
      timelineNote: "1st of next month",
      nextFollowUpAt: tomorrow,
    },
  });

  // Enquiry 3: Buyer -> Broker Property 1 (Mumbai Worli 4 BHK, assigned to Rohan Kapoor)
  const enq3 = await prisma.enquiry.upsert({
    where: { idempotencyKey: "demo-enq-buyer-broker-201" },
    update: { status: "SITE_VISIT_SCHEDULED", respondedAt: now },
    create: {
      idempotencyKey: "demo-enq-buyer-broker-201",
      propertyId: brokerProp1.id,
      senderId: buyerUser.id,
      recipientUserId: brokerUser.id,
      organizationId: brokerAgency.id,
      guestName: buyerUser.fullName,
      guestEmail: buyerUser.email,
      guestPhone: buyerUser.phone!,
      message:
        "Interested in scheduling a private viewing of the 38th floor 4 BHK Sea-View Sky Residence in Worli.",
      intent: "SITE_VISIT_REQUEST",
      status: "SITE_VISIT_SCHEDULED",
      preferredContactMethod: "PHONE",
      consentAccepted: true,
      consentVersion: "v1.0",
      whatsappOptIn: true,
      budgetMinInr: BigInt(80000000),
      budgetMaxInr: BigInt(86000000),
      timelineNote: "Evaluating sea-facing units this quarter",
      source: "PROPERTY_DETAIL",
      respondedAt: now,
    },
  });

  const lead3 = await prisma.lead.upsert({
    where: { enquiryId: enq3.id },
    update: {
      status: "SITE_VISIT_SCHEDULED",
      priority: "HOT",
      assignedAgentId: agentUser.id,
      nextFollowUpAt: twoDaysLater,
    },
    create: {
      enquiryId: enq3.id,
      propertyId: brokerProp1.id,
      advertiserUserId: brokerUser.id,
      organizationId: brokerAgency.id,
      assignedAgentId: agentUser.id,
      status: "SITE_VISIT_SCHEDULED",
      priority: "HOT",
      source: "PROPERTY_DETAIL",
      qualificationNote: "HNI buyer looking for high-floor sea view residence in Worli.",
      budgetNote: "₹8.0 Cr – ₹8.6 Cr",
      preferredLocality: "Worli Sea Face, Mumbai",
      timelineNote: "45 days",
      financingStatus: "SELF_FUNDED",
      nextFollowUpAt: twoDaysLater,
    },
  });

  const existingEnqAssign = await prisma.enquiryAssignment.count({
    where: { enquiryId: enq3.id, isActive: true },
  });
  if (existingEnqAssign === 0) {
    await prisma.enquiryAssignment.create({
      data: {
        enquiryId: enq3.id,
        organizationId: brokerAgency.id,
        assignedToUserId: agentUser.id,
        assignedByUserId: brokerUser.id,
        isActive: true,
        note: "Assigned to Rohan Kapoor for private sea-facing deck tour.",
      },
    });
  }

  const existingVisit3 = await prisma.siteVisit.count({ where: { enquiryId: enq3.id } });
  if (existingVisit3 === 0) {
    await prisma.siteVisit.create({
      data: {
        propertyId: brokerProp1.id,
        enquiryId: enq3.id,
        leadId: lead3.id,
        visitorId: buyerUser.id,
        assignedAgentId: agentUser.id,
        respondedById: brokerUser.id,
        guestName: buyerUser.fullName,
        guestEmail: buyerUser.email,
        guestPhone: buyerUser.phone,
        scheduledAt: twoDaysLater,
        scheduledEndAt: new Date(twoDaysLater.getTime() + 3600 * 1000),
        requestedWindow: "4:30 PM - 5:30 PM IST",
        status: "CONFIRMED",
        visitorNotes: "Would like to inspect the sunset view from the 38th floor deck.",
        agentNotes: "Confirmed sunset slot with Oceanic Crest concierge.",
        respondedAt: now,
      },
    });

    await prisma.leadNote.create({
      data: {
        leadId: lead3.id,
        authorId: brokerUser.id,
        content:
          "Spoke with Mr. Aarav Sharma. Very keen on the 38th floor West-facing layout. Assigned Rohan to accompany him for the sunset walkthrough.",
        isInternal: true,
      },
    });

    await prisma.leadFollowUp.create({
      data: {
        leadId: lead3.id,
        assignedToUserId: agentUser.id,
        createdByUserId: brokerUser.id,
        dueAt: tomorrow,
        status: "PENDING",
        note: "Share floor plan PDF and confirm car registration number for Worli podium entry.",
      },
    });

    await prisma.leadActivity.createMany({
      data: [
        {
          leadId: lead3.id,
          actorId: buyerUser.id,
          activityType: "ENQUIRY_CREATED",
          summary: "Buyer submitted enquiry and requested a site visit.",
          isBuyerVisible: true,
        },
        {
          leadId: lead3.id,
          actorId: brokerUser.id,
          activityType: "AGENT_ASSIGNED",
          summary: "Assigned lead to Senior Property Advisor Rohan Kapoor.",
          isBuyerVisible: true,
        },
        {
          leadId: lead3.id,
          actorId: brokerUser.id,
          activityType: "SITE_VISIT_CONFIRMED",
          summary: "Site visit confirmed for 4:30 PM IST.",
          isBuyerVisible: true,
        },
      ],
    });
  }

  // Enquiry 4: Tenant -> Broker Property 3 (Whitefield Co-living Studio)
  const enq4 = await prisma.enquiry.upsert({
    where: { idempotencyKey: "demo-enq-tenant-broker-203" },
    update: { status: "CONTACTED", respondedAt: now },
    create: {
      idempotencyKey: "demo-enq-tenant-broker-203",
      propertyId: brokerProp3.id,
      senderId: tenantUser.id,
      recipientUserId: brokerUser.id,
      organizationId: brokerAgency.id,
      guestName: tenantUser.fullName,
      guestEmail: tenantUser.email,
      guestPhone: tenantUser.phone!,
      message:
        "Hi, looking for a single-occupancy executive studio in Aura Co-Living Whitefield with covered two-wheeler/car parking.",
      intent: "RENT_ENQUIRY",
      status: "CONTACTED",
      preferredContactMethod: "PHONE",
      consentAccepted: true,
      consentVersion: "v1.0",
      whatsappOptIn: true,
      budgetMinInr: BigInt(22000),
      budgetMaxInr: BigInt(25000),
      source: "PROPERTY_DETAIL",
      respondedAt: now,
    },
  });

  await prisma.lead.upsert({
    where: { enquiryId: enq4.id },
    update: { status: "CONTACTED", priority: "WARM" },
    create: {
      enquiryId: enq4.id,
      propertyId: brokerProp3.id,
      advertiserUserId: brokerUser.id,
      organizationId: brokerAgency.id,
      assignedAgentId: brokerUser.id,
      status: "CONTACTED",
      priority: "WARM",
      source: "PROPERTY_DETAIL",
      qualificationNote: "Shared brochure and studio availability for 4th floor east-facing room.",
      budgetNote: "₹24,000/month all-inclusive",
      preferredLocality: "Whitefield, Bengaluru",
      nextFollowUpAt: tomorrow,
    },
  });

  // Enquiry 5: Buyer -> Builder Property 1 (Bengaluru 4 BHK Villa)
  const enq5 = await prisma.enquiry.upsert({
    where: { idempotencyKey: "demo-enq-buyer-builder-301" },
    update: { status: "INTERESTED", respondedAt: now },
    create: {
      idempotencyKey: "demo-enq-buyer-builder-301",
      propertyId: builderProp1.id,
      projectId: builderProject.id,
      senderId: buyerUser.id,
      recipientUserId: builderUser.id,
      organizationId: builderOrg.id,
      guestName: buyerUser.fullName,
      guestEmail: buyerUser.email,
      guestPhone: buyerUser.phone!,
      message:
        "Hello Singhania Skyline team, please share the cost sheet and payment schedule for the 4 BHK East-Facing Garden Villa at Singhania Horizon Greens.",
      intent: "BROCHURE_REQUEST",
      status: "INTERESTED",
      preferredContactMethod: "EMAIL",
      consentAccepted: true,
      consentVersion: "v1.0",
      whatsappOptIn: true,
      budgetMinInr: BigInt(40000000),
      budgetMaxInr: BigInt(44000000),
      source: "PROPERTY_DETAIL",
      respondedAt: now,
    },
  });

  await prisma.lead.upsert({
    where: { enquiryId: enq5.id },
    update: { status: "INTERESTED", priority: "HOT" },
    create: {
      enquiryId: enq5.id,
      propertyId: builderProp1.id,
      projectId: builderProject.id,
      advertiserUserId: builderUser.id,
      organizationId: builderOrg.id,
      assignedAgentId: builderUser.id,
      status: "INTERESTED",
      priority: "HOT",
      source: "PROPERTY_DETAIL",
      qualificationNote: "Sent official RERA brochure & milestone payment schedule.",
      budgetNote: "₹4.20 Cr",
      preferredLocality: "Whitefield, Bengaluru",
      nextFollowUpAt: tomorrow,
    },
  });

  // ---------------------------------------------------------------------------
  // 8. NOTIFICATIONS FOR ALL DEMO ACCOUNTS
  // ---------------------------------------------------------------------------
  await prisma.notification.deleteMany({
    where: {
      userId: {
        in: [buyerUser.id, tenantUser.id, ownerUser.id, brokerUser.id, agentUser.id, builderUser.id],
      },
    },
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: buyerUser.id,
        type: "SITE_VISIT_UPDATE",
        title: "Site Visit Confirmed — 3 BHK Corner Residence, Gurugram",
        body: "Rajesh Mehta confirmed your site visit for tomorrow at 11:00 AM IST.",
        actionUrl: "/dashboard/buyer/enquiries",
      },
      {
        userId: buyerUser.id,
        type: "SITE_VISIT_UPDATE",
        title: "Site Visit Confirmed — 4 BHK Sea-View Sky Residence, Worli",
        body: "Malhotra Prime Realty LLP assigned Rohan Kapoor for your 38th floor walkthrough.",
        actionUrl: "/dashboard/buyer/enquiries",
      },
      {
        userId: tenantUser.id,
        type: "ENQUIRY_RECEIVED",
        title: "Landlord Responded — 2 BHK Boutique Apartment, Indiranagar",
        body: "Rajesh Mehta marked your rental enquiry as Qualified and shared lease terms.",
        actionUrl: "/dashboard/buyer/enquiries",
      },
      {
        userId: ownerUser.id,
        type: "ENQUIRY_RECEIVED",
        title: "New Hot Buyer Enquiry — 3 BHK Corner Residence, DLF Phase 5",
        body: "Aarav Sharma requested a site visit with pre-approved home loan sanction.",
        actionUrl: "/dashboard/owner/enquiries",
      },
      {
        userId: ownerUser.id,
        type: "ENQUIRY_RECEIVED",
        title: "New Rental Enquiry — 2 BHK Indiranagar Apartment",
        body: "Priya Nair sent a rental enquiry for move-in on the 1st of next month.",
        actionUrl: "/dashboard/owner/enquiries",
      },
      {
        userId: brokerUser.id,
        type: "ENQUIRY_RECEIVED",
        title: "New High-Intent Lead — 4 BHK Sea-View Sky Residence, Worli",
        body: "Aarav Sharma requested a private viewing; assigned to Rohan Kapoor.",
        actionUrl: "/dashboard/broker/leads",
      },
      {
        userId: agentUser.id,
        type: "SITE_VISIT_UPDATE",
        title: "New Lead & Site Visit Assigned — 4 BHK Worli Sky Residence",
        body: "Vikram Malhotra assigned you to lead Aarav Sharma's site visit.",
        actionUrl: "/dashboard/broker/agency/assignments",
      },
      {
        userId: builderUser.id,
        type: "ENQUIRY_RECEIVED",
        title: "New Villa Brochure & Cost Sheet Enquiry — Singhania Horizon Greens",
        body: "Aarav Sharma requested the cost sheet for the 4 BHK Contemporary Garden Villa.",
        actionUrl: "/dashboard/builder/properties",
      },
    ],
  });

  console.info("Demo accounts and rich marketplace data seeded successfully!");
}

main()
  .catch((error) => {
    console.error("Failed to seed demo accounts:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
