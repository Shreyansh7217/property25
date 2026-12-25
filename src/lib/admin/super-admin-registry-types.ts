/**
 * Property25 — Super Admin Command Center Registry Types (Bonus Super Admin Phase)
 *
 * Strictly typed static metadata contract for all 76 core panels and 97 advanced
 * capabilities (173 total definitions across 23 categories).
 *
 * SECURITY & GOVERNANCE:
 * - Frontend availability metadata NEVER replaces server-side RBAC, session auth,
 *   ownership enforcement, or backend rollout gates (`src/modules/features/registry.ts`).
 * - Permission restrictions resolve to `RESTRICTED` (hidden from unauthorized roles)
 *   and are NEVER disguised as `COMING_SOON`.
 */

import type { PermissionCode } from "@/lib/auth/rbac";
import type { PlatformRoleType } from "@/types";

export type AdminPanelStatus =
  | "AVAILABLE"
  | "COMING_SOON"
  | "PARTIAL"
  | "RESTRICTED";

export type AdminPanelSectionKind = "CORE" | "ADVANCED";

export type AdminSidebarTier =
  | "MAIN_WORKSPACE"
  | "CORE_MANAGEMENT"
  | "FUTURE_EXPANSION"
  | "ADMINISTRATION";

export type AdminImplementationPriority = "P0" | "P1" | "P2" | "P3";

export type AdminCategoryId =
  // Core 11 Categories (01–11)
  | "platform-overview"
  | "user-management"
  | "property-management"
  | "lead-enquiry-management"
  | "projects-developers"
  | "location-management"
  | "payments-revenue"
  | "website-cms"
  | "analytics-reports"
  | "support-moderation"
  | "administration-security"
  // Advanced 12 Categories (12–23)
  | "ai-command-center"
  | "marketing-growth"
  | "communication-center"
  | "advanced-crm"
  | "financial-operations"
  | "trust-safety-compliance"
  | "seo-growth-intelligence"
  | "advertising-management"
  | "platform-infrastructure"
  | "business-operations"
  | "property-services-ecosystem"
  | "product-intelligence";

export type AdminPanelIconName =
  | "LayoutDashboard"
  | "Users"
  | "Building2"
  | "MessageSquareText"
  | "HardHat"
  | "MapPin"
  | "CreditCard"
  | "LayoutTemplate"
  | "BarChart3"
  | "LifeBuoy"
  | "ShieldCheck"
  | "Sparkles"
  | "Megaphone"
  | "PhoneCall"
  | "Target"
  | "Landmark"
  | "Scale"
  | "Search"
  | "Presentation"
  | "Server"
  | "Briefcase"
  | "Wrench"
  | "Activity"
  | "Lock"
  | "FileText"
  | "Clock"
  | "CheckCircle2"
  | "XCircle"
  | "Flag"
  | "Star"
  | "CalendarClock"
  | "FolderTree"
  | "SlidersHorizontal"
  | "UserCheck"
  | "UserX"
  | "UsersRound"
  | "Inbox"
  | "Repeat"
  | "Receipt"
  | "Wallet"
  | "Tag"
  | "Crown"
  | "Globe"
  | "Image"
  | "BookOpen"
  | "HelpCircle"
  | "FileCheck"
  | "TrendingUp"
  | "Download"
  | "AlertTriangle"
  | "MessageCircle"
  | "KeyRound"
  | "ScrollText"
  | "Settings"
  | "Bell"
  | "UserRound"
  | "Bot"
  | "Radar"
  | "GitCompareArrows"
  | "Mail"
  | "Send"
  | "Share2"
  | "Percent"
  | "PieChart"
  | "Headphones"
  | "Mic"
  | "Workflow"
  | "Award"
  | "HeartHandshake"
  | "Calculator"
  | "FileSpreadsheet"
  | "ShieldAlert"
  | "CopyCheck"
  | "FileLock2"
  | "Database"
  | "Cpu"
  | "Terminal"
  | "Webhook"
  | "Plug"
  | "RefreshCw"
  | "Layers"
  | "Home"
  | "Truck"
  | "ClipboardCheck"
  | "Umbrella"
  | "MousePointerClick"
  | "FlaskConical"
  | "Compass"
  | "Map"
  | "LineChart";

export interface AdminCategoryMeta {
  readonly id: AdminCategoryId;
  readonly number: number;
  readonly name: string;
  readonly shortName: string;
  readonly description: string;
  readonly icon: AdminPanelIconName;
  readonly tier: AdminSidebarTier;
  readonly sectionKind: AdminPanelSectionKind;
  readonly displayOrder: number;
}

export interface AdminPanelDefinition {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly category: AdminCategoryId;
  readonly sectionKind: AdminPanelSectionKind;
  readonly description: string;
  readonly icon: AdminPanelIconName;
  /** Audited static capability status before runtime permission filtering */
  readonly status: Exclude<AdminPanelStatus, "RESTRICTED">;
  readonly requiredPermissions: readonly PermissionCode[];
  readonly allowedRoles: readonly PlatformRoleType[];
  /** Authoritative operational route when AVAILABLE or PARTIAL */
  readonly existingRoute?: string;
  readonly existingRouteLabel?: string;
  /** Factual summary of operational capability already live today when PARTIAL */
  readonly existingCapabilitiesSummary?: string;
  /** Exactly 3 meaningful planned capabilities displayed inside Coming Soon modal */
  readonly plannedCapabilities: readonly [string, string, string];
  readonly implementationPriority: AdminImplementationPriority;
  readonly relatedFeature?: string;
  readonly displayOrder: number;
  /**
   * True when another AVAILABLE panel in the same category already links to the
   * identical route so the sidebar avoids redundant duplicate navigation links
   * while keeping all 173 panels registered and searchable.
   */
  readonly deduplicatedInSidebar?: boolean;
  readonly keywords: readonly string[];
}

export const ADMIN_COMING_SOON_MESSAGE =
  "This module is part of the planned Property25 platform expansion and is not available yet.";

export const SUPER_ADMIN_ONLY_ROLES: readonly PlatformRoleType[] = ["SUPER_ADMIN"];
export const ADMIN_AND_SUPER_ROLES: readonly PlatformRoleType[] = [
  "SUPER_ADMIN",
  "ADMIN",
];
export const MODERATION_ROLES: readonly PlatformRoleType[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "MODERATOR",
];
export const SUPPORT_ROLES: readonly PlatformRoleType[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "SUPPORT_STAFF",
];
