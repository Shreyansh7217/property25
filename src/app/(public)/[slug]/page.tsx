import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CmsDynamicPageRenderer } from "@/components/cms/cms-sections";
import { getCurrentActor } from "@/lib/auth/session";
import {
  getPublishedOrSeededCmsPage,
  resolveCmsRedirect,
} from "@/modules/website/service";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
};

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  if (slug === "home" || slug.includes(".")) {
    return {
      title: { absolute: "Page Not Found | property25" },
      robots: { index: false, follow: false },
    };
  }

  const allowPreview = query.preview === "1" || query.preview === "true";
  const actor = allowPreview ? await getCurrentActor() : null;
  const page = await getPublishedOrSeededCmsPage(slug, { allowPreview, actor });
  if (!page || (page.noIndex && !page.isPreview)) {
    return {
      title: { absolute: "Page Not Found | property25" },
      robots: { index: false, follow: false },
    };
  }

  return {
    title: page.seoTitle ?? page.title,
    description: page.seoDescription ?? page.summary ?? undefined,
    alternates: page.canonicalUrl ? { canonical: page.canonicalUrl } : undefined,
    robots:
      page.noIndex || page.isPreview
        ? { index: false, follow: false }
        : { index: true, follow: true },
  };
}

export default async function PublishedCmsPage({ params, searchParams }: PageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  if (slug === "home" || slug.includes(".")) notFound();

  const redirectTarget = await resolveCmsRedirect(`/${slug}`);
  if (redirectTarget) {
    redirect(redirectTarget.destinationPath);
  }

  const allowPreview = query.preview === "1" || query.preview === "true";
  const actor = allowPreview ? await getCurrentActor() : null;
  const page = await getPublishedOrSeededCmsPage(slug, { allowPreview, actor });

  if (!page || (page.noIndex && !page.isPreview)) {
    notFound();
  }

  return (
    <>
      {slug === "privacy-policy" && (
        <section className="mx-auto my-8 max-w-5xl space-y-4 rounded-2xl border bg-white p-6">
          <h1 className="text-2xl font-bold">Account verification and property activity</h1>
          <p>
            We collect your name and email to manage your account. Property Viewers must sign in and provide a mobile number to access property photos and exact locations. Mobile OTP verification is not required for Viewers. Other account verification flows may use our SMS provider; plaintext verification codes are not stored in the Property25 database.
          </p>
          <p>
            Registered users have an internal potential-lead profile. Account logins, property views, saved properties, explicit searches and enquiries help authorized staff improve discovery and respond to property-related requests. Activity is an interest signal; staff decide qualification.
          </p>
          <p>
            When you register for launch updates, we store your name and mobile number, plus any email address or preferred city you provide. The internal lead record includes the contact consent wording and time. Authorized property25 staff may use these details to follow up about the launch and related listings. This registration does not create an account or send your details to advertisers.
          </p>
          <p>
            Viewing a property does not share your phone or email with its broker or owner. Contact sharing occurs through a disclosed enquiry or another explicitly authorized action. Phone verification is not consent to promotional messages. Marketing requires separate applicable consent and opt-out controls.
          </p>
          <p>
            You can review your profile, communication preferences and active sessions in your account, or contact support about correction, access or deletion requests. This notice supplements the published privacy policy below.
          </p>
        </section>
      )}
      <CmsDynamicPageRenderer page={page} />
    </>
  );
}
