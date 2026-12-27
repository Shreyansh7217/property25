export function formatLeadIntentLabel(intent: string): string {
  switch (intent.toUpperCase()) {
    case "BUY_ENQUIRY":
      return "Buy Enquiry";
    case "RENT_ENQUIRY":
      return "Rent Enquiry";
    case "SITE_VISIT_REQUEST":
    case "SITE_VISIT":
      return "Site Visit";
    case "CALLBACK_REQUEST":
    case "CALLBACK":
      return "Callback";
    case "BROCHURE_REQUEST":
      return "Brochure";
    default:
      return intent
        .toLowerCase()
        .split("_")
        .map((part) => (part ? (part[0] ?? "").toUpperCase() + part.slice(1) : ""))
        .join(" ");
  }
}

export function formatLeadSourceLabel(source: string): string {
  switch (source.toUpperCase()) {
    case "PROPERTY_DETAIL":
      return "Property Page";
    case "SEARCH_LISTING":
      return "Search Listing";
    case "PROJECT_DETAIL":
      return "Project Page";
    case "CALLBACK_FORM":
      return "Callback Form";
    case "WHATSAPP":
      return "WhatsApp";
    case "LISTING_REQUEST":
      return "Listing Request";
    default:
      return source
        .toLowerCase()
        .split("_")
        .map((part) => (part ? (part[0] ?? "").toUpperCase() + part.slice(1) : ""))
        .join(" ");
  }
}

export function formatLeadStageLabel(status: string): string {
  switch (status.toUpperCase()) {
    case "NEW":
      return "New";
    case "CONTACTED":
      return "Contacted";
    case "QUALIFIED":
      return "Qualified";
    case "INTERESTED":
      return "Interested";
    case "SITE_VISIT_SCHEDULED":
      return "Site Visit";
    case "SITE_VISIT_COMPLETED":
      return "Visit Done";
    case "NEGOTIATION":
      return "Negotiation";
    case "CLOSED_WON":
      return "Closed Won";
    case "CLOSED_LOST":
      return "Closed Lost";
    case "NOT_INTERESTED":
      return "Not Interested";
    case "SPAM":
      return "Spam";
    default:
      return status.replaceAll("_", " ");
  }
}

export function formatContactMethodLabel(method: string): string {
  switch (method.toUpperCase()) {
    case "PHONE":
      return "Phone";
    case "WHATSAPP":
      return "WhatsApp";
    case "EMAIL":
      return "Email";
    case "PHONE_WHATSAPP":
    case "PHONE/WHATSAPP":
      return "Phone or WhatsApp";
    default:
      return method
        .toLowerCase()
        .split("_")
        .map((part) => (part ? (part[0] ?? "").toUpperCase() + part.slice(1) : ""))
        .join(" ");
  }
}

/** "HOT" reads as shouting; the codes stay in the data. */
export function formatLeadPriorityLabel(priority: string): string {
  return priority.charAt(0).toUpperCase() + priority.slice(1).toLowerCase();
}

export function formatAgencyRoleLabel(role: string): string {
  const text = role.toLowerCase().replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
