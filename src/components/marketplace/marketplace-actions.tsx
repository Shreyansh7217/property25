"use client";

import * as React from "react";
import { Check, Heart, Share2, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { MotionScaleTap } from "@/components/ui/motion-primitives";

export interface WishlistButtonProps {
  saved: boolean;
  onToggle: (nextSaved: boolean) => Promise<void> | void;
  disabled?: boolean;
  propertyTitle?: string;
  size?: "compact" | "default";
  variant?: "icon" | "button";
  className?: string;
}

/**
 * Reusable WishlistButton with honest async state handling.
 * Never falsely displays a saved state when onToggle rejects or throws.
 */
export function WishlistButton({
  saved,
  onToggle,
  disabled = false,
  propertyTitle,
  size = "default",
  variant = "icon",
  className,
}: WishlistButtonProps) {
  const [loading, setLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const label = saved
    ? propertyTitle
      ? `Remove ${propertyTitle} from saved properties`
      : "Remove from saved properties"
    : propertyTitle
      ? `Save ${propertyTitle} to wishlist`
      : "Save property to wishlist";

  const handleClick = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (disabled || loading) return;

    setErrorMessage(null);
    setLoading(true);
    try {
      await onToggle(!saved);
    } catch (err) {
      setErrorMessage(
        err instanceof Error && err.message
          ? err.message
          : "Could not update saved state."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cn("inline-flex flex-col items-end gap-1", className)}>
      <MotionScaleTap>
        {variant === "button" ? (
          <Button
            type="button"
            variant={saved ? "outline" : "ghost"}
            size={size === "compact" ? "compact" : "default"}
            disabled={disabled}
            loading={loading}
            aria-pressed={saved}
            aria-label={label}
            onClick={handleClick}
            leadingIcon={
              <Heart
                className={cn(
                  "size-4",
                  saved ? "fill-primary text-primary" : "text-foreground"
                )}
              />
            }
          >
            {saved ? "Saved" : "Save"}
          </Button>
        ) : (
          <IconButton
            label={label}
            variant="surface"
            shape="circle"
            size={size === "compact" ? "compact" : "default"}
            active={saved}
            disabled={disabled}
            loading={loading}
            onClick={handleClick}
          >
            <Heart
              className={cn(
                "size-[18px] transition-colors",
                saved ? "fill-primary text-primary" : "text-foreground"
              )}
              aria-hidden="true"
            />
          </IconButton>
        )}
      </MotionScaleTap>
      {errorMessage ? (
        <span
          role="alert"
          className="rounded bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive"
        >
          {errorMessage}
        </span>
      ) : null}
    </div>
  );
}

export interface ShareButtonProps {
  title: string;
  url: string;
  text?: string;
  variant?: "icon" | "button";
  size?: "compact" | "default";
  className?: string;
}

/**
 * Reusable Share control supporting native Web Share API with clipboard fallback
 * and accurate copied/error feedback (zero fabricated share counters or trackers).
 */
export function ShareButton({
  title,
  url,
  text,
  variant = "button",
  size = "default",
  className,
}: ShareButtonProps) {
  const [status, setStatus] = React.useState<"idle" | "copied" | "error">("idle");

  const handleShare = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setStatus("idle");

    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({ title, text: text ?? title, url });
        setStatus("copied");
      } else if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setStatus("copied");
      } else {
        setStatus("error");
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setStatus("error");
    }
  };

  React.useEffect(() => {
    if (status === "idle") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2600);
    return () => window.clearTimeout(timer);
  }, [status]);

  return (
    <div className={cn("inline-flex items-center gap-1.5", className)}>
      {variant === "icon" ? (
        <IconButton
          label={status === "copied" ? "Link copied" : `Share ${title}`}
          tooltip={status === "copied" ? "Link copied" : "Share listing"}
          variant="outline"
          shape="circle"
          size={size === "compact" ? "compact" : "default"}
          onClick={handleShare}
        >
          {status === "copied" ? (
            <Check className="size-4 text-success" aria-hidden="true" />
          ) : (
            <Share2 className="size-4" aria-hidden="true" />
          )}
        </IconButton>
      ) : (
        <Button
          type="button"
          variant="outline"
          size={size === "compact" ? "compact" : "default"}
          leadingIcon={
            status === "copied" ? (
              <Check className="text-success" />
            ) : (
              <Share2 />
            )
          }
          onClick={handleShare}
        >
          {status === "copied" ? "Link Copied" : "Share"}
        </Button>
      )}
      {status === "error" ? (
        <span role="alert" className="text-xs font-medium text-destructive">
          Copy failed
        </span>
      ) : null}
    </div>
  );
}

export interface ContactIdentityProps {
  name: string;
  roleLabel: "Property Owner" | "Broker" | "Builder" | "Customer" | "Support" | string;
  subtitle?: string;
  avatarUrl?: string | null;
  /** Render verified indicator strictly when backed by real verification status */
  isVerified?: boolean;
  verifiedLabel?: string;
  size?: "sm" | "md";
  action?: React.ReactNode;
  className?: string;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "P25";
  if (parts.length === 1) return (parts[0] ?? "P").slice(0, 2).toUpperCase();
  return `${parts[0]?.[0] ?? ""}${parts[parts.length - 1]?.[0] ?? ""}`.toUpperCase();
}

/**
 * Reusable identity lockup for Property Owners, Brokers, Builders, Customers, and Support.
 * Uses real avatar image when provided or clean initials fallback; never fabricates portraits
 * or unverified badges.
 */
export function ContactIdentity({
  name,
  roleLabel,
  subtitle,
  avatarUrl,
  isVerified = false,
  verifiedLabel = "Verified",
  size = "md",
  action,
  className,
}: ContactIdentityProps) {
  return (
    <div className={cn("flex min-w-0 items-center justify-between gap-3", className)}>
      <div className="flex min-w-0 items-center gap-3">
        <Avatar
          className={cn(
            "shrink-0 border border-border",
            size === "sm" ? "size-9" : "size-11"
          )}
        >
          {avatarUrl ? <AvatarImage src={avatarUrl} alt={name} /> : null}
          <AvatarFallback className="bg-secondary-subtle font-display text-xs font-bold text-slate-blue-700">
            {getInitials(name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <p
              className={cn(
                "truncate font-display font-bold text-foreground",
                size === "sm" ? "text-xs" : "text-sm"
              )}
            >
              {name}
            </p>
            {isVerified ? (
              <Badge variant="success" className="gap-1 py-0 text-[11px]">
                <ShieldCheck className="size-3" aria-hidden="true" />
                <span>{verifiedLabel}</span>
              </Badge>
            ) : null}
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {roleLabel}
            {subtitle ? ` · ${subtitle}` : ""}
          </p>
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
