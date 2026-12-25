"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  ChevronDown,
  CreditCard,
  FileText,
  LifeBuoy,
  Lock,
  MessageSquareText,
  PlusCircle,
  ShieldCheck,
  Zap,
} from "lucide-react";
import type { PermissionCode } from "@/lib/auth/rbac";
import type { AdminActorPermissionContext } from "@/lib/admin/super-admin-feature-registry";
import { cn } from "@/lib/utils/cn";

interface QuickActionEntry {
  id: string;
  label: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  requiredPermission?: PermissionCode;
  requiredFeatureKey?: string;
}

const ADMIN_QUICK_ACTIONS: readonly QuickActionEntry[] = [
  {
    id: "qa-pending-properties",
    label: "Review Pending Properties",
    description: "Inspect listings awaiting moderation",
    href: "/admin/properties/pending",
    icon: Building2,
    requiredPermission: "property:moderate",
  },
  {
    id: "qa-verifications",
    label: "Review Business Verifications",
    description: "Broker & builder verification queue",
    href: "/admin/verifications",
    icon: ShieldCheck,
    requiredPermission: "admin:review_business_verifications",
  },
  {
    id: "qa-enquiries",
    label: "View New Enquiries",
    description: "Inbound buyer & tenant enquiries",
    href: "/admin/enquiries?status=NEW",
    icon: MessageSquareText,
    requiredPermission: "admin:view_users",
    requiredFeatureKey: "admin_enquiries_and_listing_requests",
  },
  {
    id: "qa-payments",
    label: "Open Payment Ledger",
    description: "Verified listing orders & transactions",
    href: "/admin/payments",
    icon: CreditCard,
    requiredPermission: "admin:manage_system_settings",
  },
  {
    id: "qa-support",
    label: "Review Support Tickets",
    description: "Customer & advertiser support desk",
    href: "/admin/support/tickets",
    icon: LifeBuoy,
    requiredPermission: "support:access_tickets",
  },
  {
    id: "qa-add-property",
    label: "Add New Property",
    description: "Create a managed marketplace listing",
    href: "/admin/properties/new",
    icon: PlusCircle,
    requiredPermission: "property:moderate",
  },
  {
    id: "qa-cms",
    label: "Edit Website CMS",
    description: "Manage pages, hero copy & legal text",
    href: "/admin/cms",
    icon: FileText,
    requiredPermission: "admin:manage_cms_content",
  },
  {
    id: "qa-features",
    label: "Feature Governance",
    description: "Inspect active & locked platform flags",
    href: "/admin/settings/features",
    icon: Lock,
    requiredPermission: "admin:manage_system_settings",
  },
];

/**
 * Compact Global Quick Actions dropdown for Super Admin Header (Section 17)
 * - Strictly routes to authorized non-destructive workflows.
 * - Filtered by live RBAC permissions & feature keys.
 */
export function AdminQuickActionsMenu({
  permissionContext,
  activeFeatureKeys,
}: {
  permissionContext: AdminActorPermissionContext;
  activeFeatureKeys: ReadonlySet<string>;
}) {
  const [open, setOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement | null>(null);

  const visibleActions = React.useMemo(() => {
    const isSuper = permissionContext.roles.includes("SUPER_ADMIN");
    return ADMIN_QUICK_ACTIONS.filter((action) => {
      if (action.requiredFeatureKey && !activeFeatureKeys.has(action.requiredFeatureKey)) {
        return false;
      }
      if (!action.requiredPermission) return true;
      return isSuper || permissionContext.permissions.has(action.requiredPermission);
    });
  }, [activeFeatureKeys, permissionContext]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onMouseDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [open]);

  if (visibleActions.length === 0) return null;

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        data-testid="admin-quick-actions-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Quick administrative actions"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-burgundy-200/90 bg-ivory-50 px-2.5 text-xs font-semibold text-burgundy-700 transition-colors hover:border-burgundy-300 hover:bg-burgundy-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden md:inline">Quick Actions</span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-burgundy-600 transition-transform",
            open && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Quick administrative actions menu"
          data-testid="admin-quick-actions-menu"
          className="absolute right-0 z-50 mt-2 w-72 rounded-xl border border-p25-neutral-200 bg-surface p-1.5 shadow-elevated"
        >
          <div className="border-b border-p25-neutral-200/80 px-2.5 py-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-burgundy-700">
              Authorized Workflows
            </p>
            <p className="mt-0.5 text-[11px] text-slate-blue-700">
              Jump directly into active administrative queues
            </p>
          </div>
          <div className="max-h-80 space-y-0.5 overflow-y-auto py-1">
            {visibleActions.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.id}
                  role="menuitem"
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors hover:bg-ivory-50 focus-visible:bg-ivory-50 focus-visible:outline-none"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-p25-neutral-200 bg-surface text-slate-blue-700">
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-p25-neutral-900">
                      {item.label}
                    </span>
                    <span className="block truncate text-[11px] text-slate-blue-700">
                      {item.description}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
