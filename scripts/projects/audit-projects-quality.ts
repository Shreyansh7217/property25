import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { runProjectsDataQualityAudit } from "@/modules/projects/admin-service";

/**
 * BE-04 Phase 45 & Phase 46 Read-Only Project & Developer Data Quality + Index Audit CLI.
 * Produces non-destructive diagnostics across Projects, Developers, Phases, Towers,
 * Unit Configurations, Units, Media, RERA records, and MongoDB query plans.
 */

function loadLocalEnv(): void {
  for (const envFile of [".env.local", ".env"]) {
    const full = path.resolve(process.cwd(), envFile);
    if (!fs.existsSync(full)) continue;
    for (const line of fs.readFileSync(full, "utf8").split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (match && !process.env[match[1]!]) {
        process.env[match[1]!] = match[2]!.replace(/^["']|["']$/g, "");
      }
    }
  }
}

async function main() {
  loadLocalEnv();
  const report = await runProjectsDataQualityAudit();
  const db = mongoose.connection.db!;

  // Verify MongoDB query plans on core project/developer queries
  const explainSummary: Record<string, string> = {};
  const checkPlan = async (label: string, col: string, filter: Record<string, unknown>) => {
    const exp = await db.collection(col).find(filter).explain("queryPlanner");
    const serialized = JSON.stringify(
      (exp as { queryPlanner?: { winningPlan?: unknown } }).queryPlanner?.winningPlan ?? {}
    );
    explainSummary[label] = serialized.includes("IXSCAN") ? "IXSCAN (indexed)" : "COLLSCAN";
  };

  await Promise.all([
    checkPlan("public_active_projects", "projects", {
      status: "ACTIVE",
      isFeatured: true,
      deletedAt: null,
    }),
    checkPlan("projects_by_developer", "projects", {
      organizationId: "cmwloacwv002tscr2n1g6lfxz",
    }),
    checkPlan("projects_by_slug", "projects", {
      slug: "singhania-horizon-greens-whitefield",
    }),
    checkPlan("towers_by_project", "towers", {
      projectId: "cmwloacy10039scr2lwctiou5",
    }),
    checkPlan("units_by_project_availability", "units", {
      projectId: "cmwloacy10039scr2lwctiou5",
      availabilityStatus: "AVAILABLE",
    }),
    checkPlan("verified_developers", "organizations", {
      type: "BUILDER_DEVELOPER",
      status: "VERIFIED",
      deletedAt: null,
    }),
  ]);

  console.log("\n=== BE-04 PROJECTS & DEVELOPERS QUALITY + INDEX AUDIT ===");
  console.log(JSON.stringify({ ...report, queryPlanAudit: explainSummary }, null, 2));
}

main()
  .catch((err) => {
    console.error("[BE-04 Audit Error]", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => undefined);
  });
