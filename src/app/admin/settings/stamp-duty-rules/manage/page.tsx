import type { Metadata } from "next";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminStampDutyRolloutLockedScreen,
  AdminStampDutyRuleManager,
} from "@/components/admin/admin-stamp-duty-rule-manager";
import {
  AuthorizationError,
  assertPermission,
  getCurrentActor,
} from "@/lib/auth/session";
import { isStampDutyDbEngineEnabled } from "@/lib/calculators/stamp-duty-rollout-gate";
import {
  VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
  compareStaticVsVersionedRuleEngine,
} from "@/lib/calculators/stamp-duty-static-migration";
import { listAdminStampDutyRules } from "@/modules/calculators/stamp-duty-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Manage Versioned Stamp Duty Rules | property25 Super Admin",
  robots: { index: false, follow: false },
};

export default async function AdminStampDutyRulesManagePage() {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "admin:access_dashboard");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Versioned Stamp Duty Rule Management" />;
    }
    throw error;
  }

  if (!isStampDutyDbEngineEnabled()) {
    return (
      <AdminShell
        title="Versioned Stamp Duty Rule Management"
        eyebrow="Finance"
        description="State stamp duty and registration rules."
      >
        <AdminStampDutyRolloutLockedScreen />
      </AdminShell>
    );
  }

  const [dbData, parityReport] = await Promise.all([
    listAdminStampDutyRules(actor).catch(() => ({
      items: [],
      staticBaselineCount: VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES.length,
    })),
    Promise.resolve(compareStaticVsVersionedRuleEngine()),
  ]);

  return (
    <AdminShell
      title="Versioned Stamp Duty & Registration Rule Engine"
      eyebrow="Finance"
      description="Draft state rules, add their official source and see earlier versions."
    >
      <AdminStampDutyRuleManager
        initialDbRules={dbData.items}
        verifiedBaselineRules={VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES}
        parityReport={parityReport}
      />
    </AdminShell>
  );
}
