"use client";

import * as React from "react";
import { AdminFeatureProvider } from "@/components/admin/admin-feature-context";
import { AdminKpiCard } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";
import { FEATURE_REGISTRY } from "@/modules/features/registry";

const ACTIVE_CORE_KEYS = FEATURE_REGISTRY.filter(
  (f) => f.isProtectedCore || f.defaultLaunchState === "ACTIVE"
).map((f) => f.featureKey);

export function SuperAdminArchitecturePreviewClient() {
  return (
    <AdminFeatureProvider
      initialActiveFeatureKeys={ACTIVE_CORE_KEYS}
      adminProfile={{
        fullName: "Aarav Mehta",
        email: "superadmin@property25.test",
        roleLabel: "SUPER ADMIN",
      }}
    >
      <AdminShell
        title="Executive Dashboard"
        eyebrow="Platform Overview"
        description="Operational platform governance, property moderation, user management, and planned Super Admin Command Center architecture."
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <AdminKpiCard
              label="Active Listings"
              value={128}
              detail="Verified public inventory"
            />
            <AdminKpiCard
              label="Pending Moderation"
              value={9}
              detail="Awaiting review"
            />
            <AdminKpiCard
              label="Registered Accounts"
              value={642}
              detail="Owners, brokers & buyers"
            />
            <AdminKpiCard
              label="Open Support Tickets"
              value={4}
              detail="Assigned to admin desk"
            />
          </div>

          <section className="rounded-2xl border border-border bg-surface p-6 shadow-subtle">
            <h2 className="font-display text-lg font-bold text-foreground">
              Operational Platform Workspace
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Existing Super Admin operational pages remain fully preserved. Detailed Super Admin page redesigns are scheduled for Prompts 41–47.
            </p>
          </section>
        </div>
      </AdminShell>
    </AdminFeatureProvider>
  );
}
