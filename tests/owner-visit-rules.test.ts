import { describe, expect, it } from "vitest";
import { ownerVisitDecisionProblem as problem, parseProposedVisitTime } from "@/lib/crm/visit-transitions";

const now = new Date("2026-03-01T06:00:00Z");
const ahead = "2026-03-02T06:00:00Z";
const passed = "2026-02-28T06:00:00Z";

describe("what an owner may do with a visit", () => {
  it("never reopens a visit the buyer cancelled or one that is over", () => {
    for (const status of ["CANCELLED", "DECLINED", "COMPLETED", "NO_SHOW"]) {
      for (const decision of ["CONFIRM", "DECLINE", "COMPLETE", "RESCHEDULE_REQUEST"] as const) {
        expect(problem(decision, { status, scheduledAt: ahead }, now)).toMatch(/already closed/);
      }
    }
  });
  it("confirms only a future request, including one with a proposed time the buyer agreed to", () => {
    expect(problem("CONFIRM", { status: "REQUESTED", scheduledAt: ahead }, now)).toBeNull();
    expect(problem("CONFIRM", { status: "RESCHEDULED", scheduledAt: ahead }, now)).toBeNull();
    expect(problem("CONFIRM", { status: "REQUESTED", scheduledAt: passed }, now)).toMatch(/passed/);
    expect(problem("CONFIRM", { status: "CONFIRMED", scheduledAt: ahead }, now)).toMatch(/already confirmed/);
  });
  it("completes only a confirmed visit whose time has come", () => {
    expect(problem("COMPLETE", { status: "CONFIRMED", scheduledAt: passed }, now)).toBeNull();
    expect(problem("COMPLETE", { status: "CONFIRMED", scheduledAt: ahead }, now)).toMatch(/after its scheduled time/);
    expect(problem("COMPLETE", { status: "REQUESTED", scheduledAt: passed }, now)).toMatch(/Confirm the visit/);
  });
  it("accepts a proposed time only in the future", () => {
    expect(parseProposedVisitTime(ahead, now)?.toISOString()).toBe("2026-03-02T06:00:00.000Z");
    for (const value of [passed, "soon", "", null]) expect(parseProposedVisitTime(value, now)).toBeNull();
  });
});
