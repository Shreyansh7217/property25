import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProjectContactPanel } from "@/components/projects/project-contact-panel";
import { indiaTimeToIso, isVisitTimeOpen, toIndiaTimeField, visitWindowStart } from "@/lib/property/visit-time";

vi.mock("next/navigation", () => ({ usePathname: () => "/projects/p", useRouter: () => ({ push: vi.fn() }) }));

afterEach(() => vi.unstubAllGlobals());

describe("visit times", () => {
  it("reads the field as India time on any device", () => {
    expect(indiaTimeToIso("2026-12-30T11:00")).toBe("2026-12-30T05:30:00.000Z");
    expect(toIndiaTimeField(new Date("2026-12-30T20:00:00.000Z"))).toBe("2026-12-31T01:30");
    expect(indiaTimeToIso("soon")).toBeNull();
  });

  it("closes windows that have passed or are too near", () => {
    const now = Date.parse("2026-12-30T07:00:00.000Z"); // 12:30 PM in India
    const open = (slot: string) => isVisitTimeOpen(`2026-12-30T${visitWindowStart(slot)}`, 2, now);
    expect(open("Morning (10:00 AM – 12:30 PM IST)")).toBe(false);
    expect(open("Afternoon (12:30 PM – 4:00 PM IST)")).toBe(false);
    expect(open("Evening (4:00 PM – 7:00 PM IST)")).toBe(true);
  });
});

describe("project enquiry form", () => {
  const panel = (
    <ProjectContactPanel
      projectId="project-1"
      projectName="Lake View"
      builderName="Fixture Developers"
      localityCity="Baner, Pune"
      priceDisplay="₹50 Lakh"
    />
  );
  const fill = () => {
    fireEvent.change(screen.getByLabelText(/Full Name/), { target: { value: "Test Person" } });
    fireEvent.change(screen.getByLabelText(/Mobile Number/), { target: { value: "9810010001" } });
    fireEvent.change(screen.getByLabelText(/Email Address/), { target: { value: "person@example.test" } });
    fireEvent.click(screen.getByRole("checkbox"));
  };

  it("shows the reason a request failed, keeps the details and retries as the same request", async () => {
    const replies = [
      new Response(JSON.stringify({ error: "VALIDATION_ERROR", message: "Too many enquiries. Please wait." }), { status: 400 }),
      new Response(JSON.stringify({ enquiryId: "enquiry-abcdef12" }), { status: 201 }),
    ];
    const fetchMock = vi.fn<typeof fetch>(async () => replies.shift()!);
    vi.stubGlobal("fetch", fetchMock);
    render(panel);
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Send Project Enquiry" }));
    expect(await screen.findByText("Too many enquiries. Please wait.")).toBeInTheDocument();
    expect(screen.getByLabelText(/Full Name/)).toHaveValue("Test Person");

    fireEvent.click(screen.getByRole("button", { name: "Send Project Enquiry" }));
    expect(await screen.findByText("Reference ABCDEF12")).toBeInTheDocument();
    const keys = fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init?.body)).idempotencyKey);
    expect(keys[0]).toBe(keys[1]);
  });

  it("keeps a typed message when the request type changes and refuses a past visit", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", fetchMock);
    render(panel);
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Is there a corner flat on a high floor?" } });
    fireEvent.click(screen.getByRole("tab", { name: "Site Visit" }));
    expect(screen.getByLabelText("Message")).toHaveValue("Is there a corner flat on a high floor?");
    fill();
    fireEvent.change(screen.getByLabelText(/Preferred Visit Date/), { target: { value: "2020-01-01T11:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Request Site Visit" }));
    await waitFor(() => expect(screen.getByText(/Choose a time at least 2 hours from now/)).toBeInTheDocument());
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
