"use client";

import * as React from "react";
import { BrandIdentity } from "@/components/brand/brand-logo";
import { Container } from "@/components/layout/primitives";
import { ResponsiveNavigation, type ResponsiveNavigationProps } from "@/components/navigation/responsive-navigation";
import { cn } from "@/lib/utils/cn";

export function SiteHeader(props: ResponsiveNavigationProps) {
  const [isScrolled, setIsScrolled] = React.useState(false);

  React.useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 8);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header className={cn(
      "sticky top-0 z-[var(--z-header)] w-full border-b border-border bg-surface pl-[var(--safe-left)] pr-[var(--safe-right)] pt-safe transition-shadow duration-base ease-architectural",
      isScrolled && "shadow-subtle",
    )}>
      <Container width="wide">
        <React.Suspense fallback={
          <div className="flex h-[var(--public-header-height,64px)] items-center">
            <BrandIdentity siteName={props.siteName} customLogoUrl={props.logoUrl} />
          </div>
        }>
          <ResponsiveNavigation {...props} />
        </React.Suspense>
      </Container>
    </header>
  );
}
