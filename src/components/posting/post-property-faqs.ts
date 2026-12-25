export interface DefaultPostPropertyFaq {
  id: string;
  question: string;
  answer: string;
}

export const DEFAULT_POST_PROPERTY_FAQS: DefaultPostPropertyFaq[] = [
  {
    id: "p24-faq-pricing",
    question: "How much does it cost to list a property on Property25?",
    answer:
      "Self Property Owners pay ₹99 for a 30-day listing (₹149 per 30-day renewal, one active or pending property at a time). Real Estate Brokers and Agencies pay ₹25 per 30-day listing with a minimum batch of 5 listings (₹125 per batch, ₹49 per renewal). Preparing and saving a draft is free of charge until you proceed to checkout.",
  },
  {
    id: "p24-faq-moderation",
    question: "Does my listing go live immediately after submission?",
    answer:
      "Owner and broker listings enter our moderation review queue after submission so our desk can check category accuracy, photograph quality, and compliance. You can track approval status and preview your listing privately from your Owner or Broker dashboard.",
  },
  {
    id: "p24-faq-privacy",
    question: "Will my exact flat number or personal phone number be published publicly?",
    answer:
      "No. Public property pages display only your city, locality, sector, society/project name, and PIN summary. Your street/flat address is stored strictly for moderation verification, and buyer or tenant enquiries follow your selected contact preference.",
  },
  {
    id: "p24-faq-media",
    question: "What property photos, floor plans, and media formats are supported?",
    answer:
      "You can upload JPEG, PNG, and WEBP photographs, image or PDF floor plans, MP4 or WebM walkthrough videos, and PDF brochures within configured size and count limits. SVG files are automatically blocked for security. You can choose any photo as your Cover Photo and reorder images at any time.",
  },
  {
    id: "p24-faq-offer-25",
    question: "How does the ₹25 Early-Access Offer work?",
    answer:
      "The ₹25 Early-Access Offer is an interest registration campaign for owners, brokers, and builders. No payment is collected during registration—our onboarding desk reaches out via phone or WhatsApp only when you explicitly consent.",
  },
];
