import * as React from "react";
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";

function StateOpened({ kind }: { kind: "dialog" | "sheet" }) {
  const [open, setOpen] = React.useState(false);
  const Root = kind === "dialog" ? Dialog : Sheet;
  const Content = kind === "dialog" ? DialogContent : SheetContent;
  const Title = kind === "dialog" ? DialogTitle : SheetTitle;
  const Description = kind === "dialog" ? DialogDescription : SheetDescription;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Enquire</button>
      <Root open={open} onOpenChange={setOpen}>
        <Content>
          <Title>Contact</Title>
          <Description>Ask about this home</Description>
        </Content>
      </Root>
    </>
  );
}

describe("Phase 15 accessibility", () => {
  it.each(["dialog", "sheet"] as const)("returns focus to the button that opened a %s from state", async (kind) => {
    render(<StateOpened kind={kind} />);
    const opener = screen.getByRole("button", { name: "Enquire" });
    opener.focus();
    fireEvent.click(opener);
    const dialog = await screen.findByRole("dialog");
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(opener).toHaveFocus());
  });
});
