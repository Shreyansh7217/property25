/** Isolated browser smoke: a disposable MongoDB replica set, no application DB. */
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { chromium, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdir,readFile,unlink } from "node:fs/promises";
import mongoose from "mongoose";
async function main() {
  const replica = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
    binary: { version: "8.0.16" },
  });
  const origin = "http://127.0.0.1:3017";
  Object.assign(process.env, {
    MONGODB_URI: replica.getUri(),
    MONGODB_DB_NAME: "property25_browser_tests",
    AUTH_SECRET: "property25-isolated-browser-secret-at-least-32-characters",
    PUBLIC_LAUNCH_MODE: "false",
    NEXT_PUBLIC_PUBLIC_LAUNCH_MODE: "false",
    NEXT_PUBLIC_APP_URL: origin,
    SESSION_COOKIE_NAME: "property25_browser_session",
    RAZORPAY_KEY_ID: "",
    RAZORPAY_KEY_SECRET: "",
    RAZORPAY_WEBHOOK_SECRET: "",
    NEXT_DIST_DIR: ".next-listing-smoke",
    MEDIA_PROVIDER: "LOCAL_DEV",
  });
  const { prisma } = await import("../../src/lib/db/client");
  const { hashOpaqueToken, hashPassword } =
    await import("../../src/lib/auth/crypto");
  const token = randomBytes(32).toString("base64url");
  const user = await prisma.user.create({
    data: {
      fullName: "Broker Test Account",
      email: "broker@example.test",
      roles: ["BROKER"],
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    },
  });
  await prisma.roleAssignment.create({
    data: { userId: user.id, role: "BROKER", status: "ACTIVE" },
  });
  await prisma.userProfile.create({
    data: { userId: user.id, accountType: "BROKER" },
  });
  await prisma.brokerProfile.create({
    data: {
      userId: user.id,
      displayName: "Broker Test Account",
      operatingAreas: [],
    },
  });
  await prisma.authenticationSession.create({
    data: {
      userId: user.id,
      tokenHash: hashOpaqueToken(token),
      activeRole: "BROKER",
      expiresAt: new Date(Date.now() + 3600000),
      lastSeenAt: new Date(),
    },
  });
  await prisma.state.create({data:{name:"Test State",code:"TS",slug:"test-state",type:"STATE",isActive:true}});
  const city = await prisma.city.create({
    data: { name: "Test City", slug: "test-city", isActive: true },
  });
  const locality = await prisma.locality.create({
    data: {
      name: "Test Locality",
      slug: "test-locality",
      cityId: city.id,
      isActive: true,
    },
  });
  const location = await prisma.location.create({
    data: {
      city: "Test City",
      state: "Test State",
      locality: "Test Locality",
      cityRefId: city.id,
      localityRefId: locality.id,
      pincode: "110001",
    },
  });
  const category = await prisma.propertyCategoryDefinition.create({
    data: {
      code: "RESIDENTIAL",
      name: "Residential",
      slug: "residential",
      status: "ACTIVE",
      isVisible: true,
      legacyCategory: "RESIDENTIAL",
      isActive: true,
    },
  });
  const type = await prisma.propertyTypeDefinition.create({
    data: {
      code: "APARTMENT",
      name: "Apartment",
      slug: "apartment",
      categoryId: category.id,
      status: "ACTIVE",
      isVisible: true,
      isActive: true,
    },
  });
  const purposeRow = await prisma.listingPurpose.create({
    data: { code: "BUY", name: "Buy", slug: "buy", enabled: true },
  });
  await prisma.propertyCategoryPurpose.create({
    data: { categoryId: category.id, purposeId: purposeRow.id, enabled: true },
  });
  await prisma.propertyTypePurpose.create({
    data: { propertyTypeId: type.id, purposeId: purposeRow.id, enabled: true },
  });
  for (let i = 1; i <= 6; i++) {
    const property = await prisma.property.create({
      data: {
        ownerId: user.id,
        listedById: user.id,
        locationId: location.id,
        title: `Test apartment listing ${i}`,
        description:
          "A complete fixture description for the broker listing checkout test.",
        privateAddress: "Private test address",
        slug: `test-apartment-${i}`,
        referenceCode: `TEST-${i}`,
        status: "DRAFT",
        category: "RESIDENTIAL",
        propertyType: "APARTMENT",
        transactionType: "BUY",
        listingPurposeCode: "BUY",
        categoryDefinitionId: category.id,
        propertyTypeDefinitionId: type.id,
        price: 2500000,
        version: 1,
        viewsTotal: 0,
      },
    });
    await prisma.propertyMedia.create({
      data: {
        propertyId: property.id,
        mediaType: "IMAGE",
        url: "/images/categories/residential-apartments.jpg",
        isPrimary: true,
        sortOrder: 0,
      },
    });
  }
  const password = "property25-browser-fixture-password";
  const passwordHash = await hashPassword(password);
  async function account(kind: "OWNER" | "BROKER" | "BUYER", name: string) {
    const roles = kind === "OWNER" ? ["BUYER", "OWNER"] : ["BUYER"];
    const user = await prisma.user.create({
      data: {
        email: `${name}@example.test`,
        fullName: `${name} Test Account`,
        passwordHash,
        roles,
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
      },
    });
    for (const role of roles)
      await prisma.roleAssignment.create({
        data: { userId: user.id, role, status: "ACTIVE" },
      });
    await prisma.userProfile.create({
      data: { userId: user.id, accountType: kind },
    });
    if (kind === "OWNER")
      await prisma.ownerProfile.create({ data: { userId: user.id } });
    if (kind === "BROKER") {
      await prisma.brokerProfile.create({
        data: { userId: user.id, agencyName: "Pending fixture agency" },
      });
      await prisma.roleAssignment.create({
        data: { userId: user.id, role: "BROKER", status: "PENDING_REVIEW" },
      });
      await prisma.businessVerification.create({
        data: {
          userId: user.id,
          type: "BROKER",
          status: "PENDING_REVIEW",
          submittedAt: new Date(),
        },
      });
    }
    return user;
  }
  const owner = await account("OWNER", "Owner");
  const pending = await account("BROKER", "Pending");
  const viewer = await account("BUYER", "Viewer");
  const template = await prisma.property.findFirstOrThrow({
    where: { ownerId: user.id },
  });
  const {
    id: templateId,
    createdAt: templateCreated,
    updatedAt: templateUpdated,
    ...fields
  } = template;
  void templateId;
  void templateCreated;
  void templateUpdated;
  const ownerProperty = await prisma.property.create({
    data: {
      ...fields,
      ownerId: owner.id,
      listedById: owner.id,
      title: "My owner fixture property",
      slug: "owner-fixture-property",
      referenceCode: "OWNER-FIXTURE",
    },
  });
  await prisma.propertyMedia.create({
    data: {
      propertyId: ownerProperty.id,
      url: "/images/categories/residential-apartments.jpg",
      mediaType: "IMAGE",
      isPrimary: true,
      sortOrder: 0,
    },
  });
  await prisma.location.update({
    where: { id: location.id },
    data: { latitude: 28.123456, longitude: 77.123456 },
  });
  const publicProperty = await prisma.property.create({
    data: {
      ...fields,
      status: "ACTIVE",
      title: "Protected fixture property",
      slug: "protected-fixture-property",
      referenceCode: "PROTECTED-FIXTURE",
      privateAddress: "Private fixture unit 42",
    },
  });
  const publicMedia = await prisma.propertyMedia.create({
    data: {
      propertyId: publicProperty.id,
      url: "/images/properties/dlf-the-camellias.jpg",
      mediaType: "IMAGE",
      isPrimary: true,
      sortOrder: 0,
      moderationStatus: "APPROVED",
    },
  });
  const uploadedFixtureFiles:string[]=[];
  let output = "";
  const server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "dev", "-H", "127.0.0.1", "-p", "3017"],
    { env: process.env, stdio: ["ignore", "pipe", "pipe"] },
  );
  server.stdout.on("data", (chunk) => {
    output = (output + chunk).slice(-20000);
  });
  server.stderr.on("data", (chunk) => {
    output = (output + chunk).slice(-20000);
  });
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    for (let i = 0; i < 100; i++) {
      try {
        const res = await fetch(`${origin}/api/health`);
        if (res.ok) break;
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 500));
      if (i === 99) throw new Error("Test server did not become ready.");
    }
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
    });
    await context.addCookies([
      {
        name: "property25_browser_session",
        value: token,
        url: origin,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    const page = await context.newPage();
    await page.goto(`${origin}/dashboard/broker/properties`, {
      waitUntil: "networkidle",
      timeout: 90000,
    });
    await expect(
      page.getByRole("heading", { name: "My Properties", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: "Test apartment listing 1",
        exact: true,
      }),
    ).toBeVisible();
    async function completeForm(
      propertyId: string,
      workspace: "broker" | "owner",
      submit = false,
    ) {
      await page.goto(
        `${origin}/dashboard/${workspace}/properties/${propertyId}/edit`,
        { waitUntil: "networkidle", timeout: 90000 },
      );
      for (let step = 0; step < 8; step++) {
        await page
          .getByRole("button", { name: "Next Step", exact: true })
          .click();
        const error = page.locator(
          '[role="alert"]:not(#__next-route-announcer__)',
        );
        if (await error.count())
          throw new Error(
            `Form ${workspace} blocked at step ${step}: ${await error.innerText()}`,
          );
      }
      const [saved] = await Promise.all([
        page.waitForResponse(
          (res) =>
            res.url().endsWith(`/api/account/properties/${propertyId}`) &&
            res.request().method() === "PATCH",
        ),
        page
          .getByRole("button", { name: "Save Draft", exact: true })
          .first()
          .click(),
      ]);
      if (!saved.ok())
        throw new Error(`Draft save failed: ${await saved.text()}`);
      const savedData = await saved.json();
      await expect(page.getByTestId("wizard-saved-draft-banner")).toBeVisible({
        timeout: 20000,
      });
      const draft = await context.request.get(
        `${origin}/api/account/properties/${propertyId}`,
      );
      expect(draft.ok()).toBe(true);
      expect((await draft.json()).property.version).toBe(savedData.version);
      if (submit) {
        const [response] = await Promise.all([
          page.waitForResponse(
            (res) =>
              res.url().endsWith(`/api/account/properties/${propertyId}`) &&
              res.request().method() === "PATCH" &&
              (res.request().postData() ?? "").includes('"mode":"SUBMIT"'),
            { timeout: 30000 },
          ),
          page
            .getByRole("button", {
              name:
                workspace === "owner"
                  ? "Save & continue"
                  : "Save & add to listing batch",
              exact: true,
            })
            .click(),
        ]);
        if (!response.ok())
          throw new Error(
            `Paid ${workspace} submission failed: ${await response.text()}`,
          );
        expect((await response.json()).status).toBe("PENDING_MODERATION");
      }
      console.log(
        `PASS: ${workspace} all nine form steps, persisted draft and authorized edit route`,
      );
    }
    const brokerDraft = await prisma.property.findFirstOrThrow({
      where: { ownerId: user.id, status: "DRAFT" },
    });
    const upload=await context.request.post(`${origin}/api/media/upload`,{headers:{Origin:origin},multipart:{file:{name:"listing-form-check.jpg",mimeType:"image/jpeg",buffer:await readFile("public/images/categories/residential-apartments.jpg")},mediaType:"IMAGE",altText:"Listing form test"}});
    if(!upload.ok())throw new Error(`Media upload failed: ${await upload.text()}`);
    const uploaded=(await upload.json()).asset;const asset=await prisma.cmsAsset.findUniqueOrThrow({where:{id:uploaded.assetId}});uploadedFixtureFiles.push(`storage/private-media/${asset.storageKey}`);
    await prisma.propertyMedia.create({data:{propertyId:brokerDraft.id,assetId:asset.id,url:uploaded.url,mediaType:"IMAGE",isPrimary:false,sortOrder:1}});
    expect((await context.request.get(origin+uploaded.url)).ok()).toBe(true);
    await completeForm(brokerDraft.id, "broker");
    await page.goto(`${origin}/dashboard/broker/listing-checkout`, {
      waitUntil: "networkidle",
      timeout: 90000,
    });
    const checkboxes = page.getByRole("checkbox");
    for (let i = 0; i < 5; i++) await checkboxes.nth(i).check();
    await checkboxes.nth(5).check();
    await expect(checkboxes.nth(5)).toBeChecked();
    await checkboxes.nth(5).uncheck();
    await page
      .getByRole("button", { name: "Save batch & review price" })
      .click();
    await expect(
      page.getByRole("button", { name: "Pay ₹125.00 & Submit Listings" }),
    ).toBeEnabled({ timeout: 20000 });
    await mkdir("audit-reports/property25-listing-payments", {
      recursive: true,
    });
    await page.screenshot({
      path: "audit-reports/property25-listing-payments/checkout-desktop.png",
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(
      page.getByRole("heading", { name: "Complete Your Property Listing" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: "audit-reports/property25-listing-payments/checkout-mobile.png",
      fullPage: true,
    });
    await page
      .getByRole("button", { name: "Pay ₹125.00 & Submit Listings" })
      .click();
    await expect(
      page.getByRole("alert").filter({ hasText: "credentials" }),
    ).toContainText("credentials", { timeout: 15000 });
    const history = await context.request.get(`${origin}/api/payments/history`);
    expect(history.ok()).toBe(true);
    expect((await history.json()).total).toBe(0);
    const paymentModels =
      await import("../../src/modules/listing-payments/models");
    const paidOrder = await paymentModels.ListingOrder.create({
      brokerId: user.id,
      batchId: crypto.randomUUID(),
      keyId: "isolated-test-key",
      propertyIds: [brokerDraft.id],
      unitAmountPaise: 2500,
      subtotalPaise: 2500,
      taxPaise: 0,
      totalPaise: 2500,
      taxLabel: "No additional tax configured",
      status: "CAPTURED",
    });
    await paymentModels.ListingItem.create({
      brokerId: user.id,
      orderId: paidOrder._id,
      propertyId: brokerDraft.id,
      feePaise: 2500,
      status: "PAID",
    });
    await completeForm(brokerDraft.id, "broker", true);

    await context.clearCookies();
    const unauthorized = await context.request.get(
      `${origin}/api/listing-pricing`,
    );
    expect(unauthorized.status()).toBe(401);
    const guestPage = await context.newPage();
    await guestPage.goto(`${origin}/register`, {
      waitUntil: "networkidle",
      timeout: 90000,
    });
    await expect(guestPage.getByRole("radio")).toHaveCount(0);
    await guestPage.getByRole("button",{name:/Property Lister Post properties/}).click();
    await expect(guestPage.getByRole("radio")).toHaveCount(2);
    await expect(guestPage.getByRole("radio", { checked: true })).toHaveCount(
      0,
    );
    await guestPage.setViewportSize({ width: 390, height: 844 });
    expect(
      await guestPage.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await guestPage.goto(`${origin}/property/protected-fixture-property`, {
      waitUntil: "networkidle",
      timeout: 90000,
    });
    await expect(
      guestPage.getByRole("heading", { name: "Explore the complete property" }),
    ).toBeVisible();
    const guestHtml = await guestPage.content();
    expect(guestHtml).not.toContain("Private fixture unit 42");
    expect(guestHtml).not.toContain("28.123456");
    expect(guestHtml).not.toContain("/images/properties/dlf-the-camellias.jpg");
    expect(
      (
        await context.request.get(
          `${origin}/api/property-media/${publicMedia.id}`,
        )
      ).status(),
    ).toBe(401);
    expect(
      (
        await context.request.get(
          `${origin}/images/properties/dlf-the-camellias.jpg`,
        )
      ).status(),
    ).toBe(401);
    expect(
      (
        await context.request.get(
          `${origin}/_next/image?url=${encodeURIComponent("/images/properties/dlf-the-camellias.jpg")}&w=640&q=75`,
        )
      ).status(),
    ).toBe(403);
    const guestApi = await context.request.get(
      `${origin}/api/properties/protected-fixture-property`,
    );
    expect(guestApi.ok()).toBe(true);
    const guestData = await guestApi.text();
    expect(guestData).not.toContain("Private fixture unit 42");
    expect(guestData).not.toContain("28.123456");
    async function login(email: string, redirectTo = "/dashboard") {
      const response = await context.request.post(`${origin}/api/auth/login`, {
        headers: { Origin: origin },
        data: { email, password, rememberMe: false, redirectTo },
      });
      expect(response.ok()).toBe(true);
      return (await response.json()) as { redirectTo: string };
    }
    expect((await login(pending.email)).redirectTo).toBe("/dashboard/broker");
    await guestPage.goto(`${origin}/broker/login`, {
      waitUntil: "networkidle",
      timeout: 90000,
    });
    expect(new URL(guestPage.url()).pathname).toBe("/dashboard/broker");
    await expect(
      guestPage
        .getByRole("heading", { name: /Broker.*Overview|Overview|Broker/i })
        .first(),
    ).toBeVisible();
    await context.clearCookies();
    await guestPage.goto(`${origin}/login`, {
      waitUntil: "networkidle",
      timeout: 90000,
    });
    await guestPage.getByRole("button",{name:/Property Lister Post properties/}).click();
    await guestPage.locator('input[name="email"]').fill(owner.email);
    await guestPage.locator('input[name="password"]').fill(password);
    await guestPage.getByRole("button", { name: "Sign in securely" }).click();
    await guestPage.waitForURL("**/dashboard/owner", { timeout: 60000 });
    await expect(
      guestPage.getByRole("heading", {
        name: "Your property, listed for 30 days.",
      }),
    ).toBeVisible();
    await expect(
      guestPage.locator("summary").filter({ hasText: owner.fullName }),
    ).toBeVisible();
    await completeForm(ownerProperty.id, "owner");
    await guestPage.goto(`${origin}/dashboard/owner/listing-checkout`, {
      waitUntil: "networkidle",
      timeout: 90000,
    });
    await guestPage.getByRole("checkbox").first().check();
    await guestPage
      .getByRole("button", { name: "Save batch & review price" })
      .click();
    await expect(
      guestPage.getByRole("button", { name: "Pay ₹99.00 & Submit Listings" }),
    ).toBeEnabled({ timeout: 20000 });
    expect(
      await guestPage.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await guestPage.screenshot({
      path: "audit-reports/property25-listing-payments/owner-checkout-mobile.png",
      fullPage: true,
    });
    const {OwnerEntitlement} = await import("../../src/modules/listing-payments/models");
    const {grantListingPeriods} = await import("../../src/modules/listing-payments/periods");
    const {withMongoTransaction} = await import("../../src/lib/db/mongoose-adapter");
    const ownerOrder=await paymentModels.ListingOrder.create({brokerId:owner.id,batchId:crypto.randomUUID(),accountType:"OWNER",propertyIds:[ownerProperty.id],keyId:"isolated-test",unitAmountPaise:9900,subtotalPaise:9900,taxPaise:0,totalPaise:9900,taxLabel:"Test fixture",status:"CAPTURED"});
    await OwnerEntitlement.create({_id:owner.id,orderId:ownerOrder._id,paymentId:"isolated-fixture-payment",amountPaise:9900,status:"AVAILABLE"});
    await withMongoTransaction(()=>grantListingPeriods(ownerOrder));
    await completeForm(ownerProperty.id,"owner",true);
    const ownerResult=await context.request.get(`${origin}/api/account/properties/${ownerProperty.id}`);
    expect((await ownerResult.json()).property.status).toBe("PENDING_MODERATION");
    await guestPage.goto(`${origin}/`, {
      waitUntil: "networkidle",
      timeout: 90000,
    });
    await guestPage
      .getByRole("button", { name: "Open main navigation menu" })
      .click();
    await expect(
      guestPage
        .locator("[role=dialog] summary")
        .filter({ hasText: owner.fullName }),
    ).toBeVisible();
    await context.clearCookies();
    const viewerLogin = await login(
      viewer.email,
      "/property/protected-fixture-property",
    );
    expect(viewerLogin.redirectTo).toBe(
      "/complete-profile?next=%2Fproperty%2Fprotected-fixture-property",
    );
    await guestPage.goto(origin + viewerLogin.redirectTo, {
      waitUntil: "networkidle",
      timeout: 90000,
    });
    await expect(
      guestPage.getByRole("heading", { name: "Complete Your Profile" }),
    ).toBeVisible();
    expect(
      (
        await context.request.get(
          `${origin}/api/property-media/${publicMedia.id}`,
        )
      ).status(),
    ).toBe(403);
    expect(
      (await context.request.get(`${origin}/api/admin/prospects`)).status(),
    ).toBe(403);
    await prisma.user.update({
      where: { id: viewer.id },
      data: { phone: "+919876540001", phoneVerifiedAt: new Date() },
    });
    await guestPage.goto(`${origin}/property/protected-fixture-property`, {
      waitUntil: "networkidle",
      timeout: 90000,
    });
    await expect(
      guestPage.getByText("Private fixture unit 42", { exact: false }),
    ).toBeVisible();
    expect(
      (
        await context.request.get(
          `${origin}/api/property-media/${publicMedia.id}`,
        )
      ).status(),
    ).toBe(200);
    expect(
      (
        await context.request.get(
          `${origin}/images/properties/dlf-the-camellias.jpg`,
        )
      ).status(),
    ).toBe(200);
    expect(
      (
        await context.request.post(`${origin}/api/account/activity`, {
          headers: { Origin: origin },
          data: { event: "ENQUIRY_SUBMITTED", propertyId: publicProperty.id },
        })
      ).status(),
    ).toBe(400);
    const positions = await context.request.post(
      `${origin}/api/account/property-locations`,
      { headers: { Origin: origin }, data: { ids: [publicProperty.id] } },
    );
    expect(positions.ok()).toBe(true);
    expect((await positions.json()).items[0].latitude).toBe(28.123456);
    await guestPage.screenshot({
      path: "audit-reports/property25-listing-payments/verified-property-mobile.png",
      fullPage: true,
    });
    console.log(
      "PASS: broker inventory and ₹125 batch, two-choice registration, automatic broker approval and redirects, owner ₹99 checkout and property-bound 30-day payment, mobile account menu, guest HTML/API/media/optimizer protection, phone completion return path, verified gallery/location access, private admin lead access. All financial/phone fixtures are isolated; no external payment or SMS was sent.",
    );
  } catch (error) {
    console.error(output);
    throw error;
  } finally {
    await browser?.close();
    server.kill("SIGTERM");
    for(const path of uploadedFixtureFiles)await unlink(path).catch(()=>{});
    await mongoose.disconnect();
    await replica.stop();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
