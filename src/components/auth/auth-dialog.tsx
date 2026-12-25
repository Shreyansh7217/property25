"use client";

import * as React from "react";
import { AuthFlowForm } from "@/components/auth/auth-flow-form";
import {
  ContextualAuthPrompt,
  resolveContextualAuthPrompt,
} from "@/components/auth/auth-layout";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type AuthDialogContext =
  | "wishlist"
  | "enquiry"
  | "post-property"
  | "broker"
  | "offer-25"
  | "general";

/**
 * Shared responsive authentication dialog:
 * - Desktop: focused 460px centered white modal (no decorative banner imagery).
 * - Mobile: adapts cleanly to a bottom-aligned full-width scrollable sheet with
 *   safe-area padding, visible close button, and trapped keyboard focus.
 * Reuses the production AuthFlowForm directly with zero duplicated auth logic.
 */
export function AuthDialog({
  open,
  onOpenChange,
  initialMode = "login",
  context = "general",
  redirectTo = "/properties",
  initialIntent,
  initialAccountType,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialMode?: "login" | "register";
  context?: AuthDialogContext;
  redirectTo?: string;
  initialIntent?: "VIEWER" | "LISTER";
  initialAccountType?: "BUYER" | "TENANT" | "OWNER" | "BROKER" | "BUILDER";
}) {
  const [mode, setMode] = React.useState<"login" | "register">(initialMode);

  React.useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  const prompt = resolveContextualAuthPrompt({ redirectTo, context });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-label={mode === "login" ? "Sign in to Property25" : "Create Property25 account"}
        className="max-h-[92dvh] w-full max-w-[464px] overflow-y-auto rounded-t-2xl border border-border bg-surface px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-11 shadow-floating sm:rounded-2xl sm:px-8 sm:pb-8 sm:pt-11"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>
            {mode === "login" ? "Sign in to property25" : "Create your property25 account"}
          </DialogTitle>
          <DialogDescription>
            {prompt?.description ??
              "Sign in or create an account to continue on property25."}
          </DialogDescription>
        </DialogHeader>

        <ContextualAuthPrompt prompt={prompt} className="mb-4" />

        {open ? (
          <AuthFlowForm
            mode={mode}
            compact
            title={mode === "login" ? "Welcome back" : "Create your account"}
            summary={
              mode === "login"
                ? "Choose Property Viewer to find a home, or Property Lister to manage listings."
                : "One account for your property search, ownership journey, or brokerage."
            }
            redirectTo={redirectTo}
            initialIntent={initialIntent}
            initialAccountType={initialAccountType}
            onSwitchMode={(nextMode) => setMode(nextMode)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
