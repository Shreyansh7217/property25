export interface ParsedSessionDevice {
  deviceLabel: string;
  browserLabel: string;
  osLabel: string;
  deviceType: "mobile" | "tablet" | "desktop" | "unknown";
  summary: string;
}

export function parseUserAgentSummary(userAgent: string | null | undefined): ParsedSessionDevice {
  const ua = (userAgent ?? "").trim();
  if (!ua) {
    return {
      deviceLabel: "Browser session",
      browserLabel: "Web browser",
      osLabel: "Unknown OS",
      deviceType: "unknown",
      summary: "Web browser",
    };
  }

  let browserLabel = "Web browser";
  if (/Edg\//i.test(ua)) browserLabel = "Microsoft Edge";
  else if (/OPR\/|Opera/i.test(ua)) browserLabel = "Opera";
  else if (/SamsungBrowser/i.test(ua)) browserLabel = "Samsung Internet";
  else if (/Firefox\//i.test(ua)) browserLabel = "Firefox";
  else if (/CriOS\//i.test(ua)) browserLabel = "Chrome";
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browserLabel = "Chrome";
  else if (/Safari\//i.test(ua) && !/Chrome|Chromium|Edg/i.test(ua)) browserLabel = "Safari";
  else if (/Playwright|HeadlessChrome/i.test(ua)) browserLabel = "Automated browser";

  let osLabel = "Unknown OS";
  let deviceType: ParsedSessionDevice["deviceType"] = "desktop";
  let deviceLabel = "Desktop browser";

  if (/iPhone/i.test(ua)) {
    osLabel = "iOS";
    deviceType = "mobile";
    deviceLabel = "iPhone";
  } else if (/iPad/i.test(ua)) {
    osLabel = "iPadOS";
    deviceType = "tablet";
    deviceLabel = "iPad";
  } else if (/Android/i.test(ua)) {
    osLabel = "Android";
    if (/Mobile/i.test(ua)) {
      deviceType = "mobile";
      deviceLabel = "Android phone";
    } else {
      deviceType = "tablet";
      deviceLabel = "Android tablet";
    }
  } else if (/Macintosh|Mac OS X/i.test(ua)) {
    osLabel = "macOS";
    deviceType = "desktop";
    deviceLabel = "Mac";
  } else if (/Windows NT/i.test(ua)) {
    osLabel = "Windows";
    deviceType = "desktop";
    deviceLabel = "Windows PC";
  } else if (/CrOS/i.test(ua)) {
    osLabel = "ChromeOS";
    deviceType = "desktop";
    deviceLabel = "Chromebook";
  } else if (/Linux/i.test(ua)) {
    osLabel = "Linux";
    deviceType = "desktop";
    deviceLabel = "Linux desktop";
  } else {
    deviceType = "unknown";
    deviceLabel = "Web device";
  }

  const summary =
    osLabel !== "Unknown OS"
      ? `${browserLabel} on ${osLabel}`
      : browserLabel;

  return {
    deviceLabel,
    browserLabel,
    osLabel,
    deviceType,
    summary,
  };
}

export function getInitials(fullName: string | null | undefined): string {
  const cleaned = (fullName ?? "").trim();
  if (!cleaned) return "P2";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  const first = parts[0] ?? "";
  const last = parts[parts.length - 1] ?? "";
  if (parts.length <= 1) {
    return (first.slice(0, 2) || "P2").toUpperCase();
  }
  return `${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase() || "P2";
}

export function formatAccountDateTime(
  value: string | Date | null | undefined
): string {
  if (!value) return "Not recorded";
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Not recorded";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed);
}

export function formatAccountDate(
  value: string | Date | null | undefined
): string {
  if (!value) return "Not recorded";
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Not recorded";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
  }).format(parsed);
}

export function formatRoleLabel(role: string | null | undefined): string {
  switch (role) {
    case "BUYER":
      return "Property Buyer";
    case "TENANT":
      return "Tenant";
    case "OWNER":
      return "Self Owner";
    case "BROKER":
      return "Broker Partner";
    case "BUILDER":
      return "Builder / Developer";
    case "AGENCY_ADMIN":
      return "Agency Admin";
    case "ADMIN":
      return "Admin";
    case "SUPER_ADMIN":
      return "Super Admin";
    default:
      return role ? role.replaceAll("_", " ") : "Account Member";
  }
}

export interface PasswordRequirementItem {
  id: string;
  label: string;
  met: boolean;
}

export function evaluatePasswordPolicy(
  password: string,
  confirmPassword?: string
): {
  items: PasswordRequirementItem[];
  allMet: boolean;
} {
  const hasMinLength = password.length >= 12;
  const hasNonSpaceMin = password.trim().length >= 12;
  const underMax = password.length <= 128;
  const items: PasswordRequirementItem[] = [
    {
      id: "min-length",
      label: "At least 12 characters",
      met: hasMinLength,
    },
    {
      id: "non-space",
      label: "At least 12 non-space characters",
      met: hasNonSpaceMin,
    },
  ];

  if (password.length > 100) {
    items.push({
      id: "max-length",
      label: "Maximum 128 characters",
      met: underMax,
    });
  }

  if (typeof confirmPassword === "string") {
    items.push({
      id: "match",
      label: "Passwords match",
      met: password.length > 0 && confirmPassword.length > 0 && password === confirmPassword,
    });
  }

  return {
    items,
    allMet: items.every((item) => item.met) && underMax,
  };
}

export type VerificationDisplayTone =
  | "success"
  | "warning"
  | "destructive"
  | "secondary";

export function getVerificationStatusMeta(status: string | null | undefined): {
  label: string;
  tone: VerificationDisplayTone;
  description: string;
} {
  switch (status) {
    case "VERIFIED":
      return {
        label: "Verified",
        tone: "success",
        description: "Confirmed on your Property25 account.",
      };
    case "PENDING_REVIEW":
      return {
        label: "Under review",
        tone: "warning",
        description: "Submitted and awaiting verification review.",
      };
    case "REJECTED":
      return {
        label: "Action required",
        tone: "destructive",
        description: "Update your details and resubmit for review.",
      };
    case "SUSPENDED":
      return {
        label: "Suspended",
        tone: "destructive",
        description: "Verification access is currently paused. Contact support for guidance.",
      };
    case "NOT_SUBMITTED":
      return {
        label: "Not submitted",
        tone: "secondary",
        description: "Complete your business details and submit when ready.",
      };
    case "ACTIVE":
      return {
        label: "Active",
        tone: "success",
        description: "Account access is active and in good standing.",
      };
    case "PENDING_VERIFICATION":
      return {
        label: "Email verification pending",
        tone: "warning",
        description: "Verify your email address to keep recovery and notifications working.",
      };
    default:
      return {
        label: "Not verified",
        tone: "warning",
        description: "Complete verification to strengthen account recovery.",
      };
  }
}
