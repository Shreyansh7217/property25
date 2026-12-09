"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Layers,
  MessageSquareText,
  PlusCircle,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatIndianPrice } from "@/lib/utils/format";
import type { getBuilderDashboardOverview } from "@/modules/builder/service";

export type BuilderOverviewData = Awaited<ReturnType<typeof getBuilderDashboardOverview>>;

function statusBadgeVariant(status: string): "success" | "warning" | "outline" | "destructive" {
  if (status === "ACTIVE" || status === "VERIFIED") return "success";
  if (status === "UPCOMING" || status === "PENDING_REVIEW" || status === "PENDING_VERIFICATION")
    return "warning";
  if (status === "SUSPENDED" || status === "REJECTED") return "destructive";
  return "outline";
}

export function BuilderOverviewView({
  initialOverview,
}: {
  initialOverview: BuilderOverviewData;
}) {
  const { builder, organization, summary, recentProjects, recentActivity } = initialOverview;

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <section className="overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary via-primary to-slate-900 p-6 text-primary-foreground shadow-card sm:p-8">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
                Developer &amp; Builder Portal
              </span>
              {organization ? (
                <Badge variant="outline" className="border-white/25 bg-white/10 text-[10px] text-white">
                  {organization.name} · {organization.callerMembership.roleLabel}
                </Badge>
              ) : (
                <Badge variant="warning" className="text-[10px]">
                  Developer Organization Pending
                </Badge>
              )}
              <Badge variant={statusBadgeVariant(builder.verificationStatus)} className="text-[10px]">
                {builder.isVerifiedDeveloper
                  ? "Verified Developer"
                  : `Status: ${builder.verificationStatus.replaceAll("_", " ")}`}
              </Badge>
            </div>

            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {organization ? organization.name : builder.companyName || "Builder Operations Workspace"}
            </h1>
            <p className="text-sm leading-6 text-slate-200">
              Manage authorized projects, phases, towers, unit configurations, tracked inventory availability,
              floor plans, RERA disclosures, and project enquiries with full organization isolation.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {organization?.callerMembership.canEditProjects ? (
              <Button asChild size="lg" variant="accent" className="gap-2 font-semibold shadow-subtle">
                <Link href="/dashboard/builder/projects?new=1">
                  <PlusCircle className="h-4 w-4" />
                  <span>New Project Draft</span>
                </Link>
              </Button>
            ) : null}
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <Link href="/dashboard/builder/projects">
                <span>My Projects</span>
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {!organization ? (
        <Card className="border-warning/40 bg-warning/10 shadow-subtle">
          <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
              <div className="text-sm">
                <p className="font-semibold text-foreground">
                  Authorized Developer Organization Required
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Your account is not yet linked to an active Builder/Developer organization membership.
                  Contact platform administration or accept a developer team invitation to manage projects.
                </p>
              </div>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/builder/profile">Review Builder Profile</Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {/* Real MongoDB Summary KPIs */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
        {[
          {
            label: "Total Projects",
            value: summary.totalProjects,
            hint: `${summary.draftProjects} draft · ${summary.pendingReviewProjects} in review`,
            icon: Building2,
          },
          {
            label: "Published Live",
            value: summary.activeProjects,
            hint: "Admin-approved projects",
            icon: CheckCircle2,
          },
          {
            label: "Towers & Configs",
            value: summary.totalTowers + summary.totalConfigurations,
            hint: `${summary.totalTowers} towers · ${summary.totalConfigurations} configs`,
            icon: Layers,
          },
          {
            label: "Tracked Units",
            value: summary.trackedUnits,
            hint: `${summary.availableUnits} available · ${summary.soldUnits} sold`,
            icon: ClipboardList,
          },
          {
            label: "Project Leads",
            value: summary.projectLeadsCount,
            hint: "Org-scoped enquiries",
            icon: MessageSquareText,
          },
          {
            label: "Team Members",
            value: organization?.memberCount ?? 0,
            hint: `${summary.linkedPropertiesCount} linked listing${summary.linkedPropertiesCount === 1 ? "" : "s"}`,
            icon: Users,
          },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <Card key={metric.label} className="border-border bg-surface shadow-subtle">
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {metric.label}
                  </span>
                  <Icon className="h-4 w-4 text-accent" />
                </div>
                <p className="mt-2 font-display text-2xl font-bold text-foreground">
                  {metric.value.toLocaleString("en-IN")}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{metric.hint}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Main Content Split */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <CardTitle className="font-display text-lg">Authorized Developer Projects</CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Scoped exclusively to {organization?.name ?? "your developer organization"}
              </p>
            </div>
            <Button asChild variant="ghost" size="sm" className="gap-1 text-accent">
              <Link href="/dashboard/builder/projects">
                <span>All Projects</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {recentProjects.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                No projects found for your developer organization yet. Create a project draft to begin
                adding phases, towers, unit configurations, and RERA compliance records.
              </div>
            ) : (
              recentProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={statusBadgeVariant(proj.status)} className="text-[10px]">
                        {proj.status}
                      </Badge>
                      {proj.reviewStatus === "PENDING_REVIEW" ? (
                        <Badge variant="warning" className="text-[10px]">
                          Pending Publication Review
                        </Badge>
                      ) : null}
                      <span className="text-[11px] text-muted-foreground">
                        {proj.projectType.replaceAll("_", " ")}
                      </span>
                    </div>
                    <Link
                      href={`/dashboard/builder/projects/${proj.id}`}
                      className="block truncate font-semibold text-foreground hover:text-accent hover:underline"
                    >
                      {proj.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {proj.locality}, {proj.city}
                      {proj.priceRangeMin
                        ? ` · From ${formatIndianPrice(proj.priceRangeMin).compactFormatted}`
                        : " · Price on Request"}
                      {proj.reraRegistrationNo ? ` · RERA: ${proj.reraRegistrationNo}` : ""}
                    </p>
                  </div>
                  <Button asChild size="sm" variant="outline" className="shrink-0">
                    <Link href={`/dashboard/builder/projects/${proj.id}`}>Manage Project</Link>
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg">
              <Activity className="h-4 w-4 text-accent" />
              <span>Developer Audit Activity</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {recentActivity.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                Project draft creations, inventory updates, RERA submissions, and team changes appear here.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentActivity.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border bg-background/50 px-3 py-2.5 text-xs"
                  >
                    <p className="font-semibold text-foreground">{item.action}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {item.actorName} · {item.entityType} ·{" "}
                      {new Intl.DateTimeFormat("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(item.createdAt))}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
