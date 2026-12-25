"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils/cn";

export interface MotionFadeInProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

/**
 * Subtle below-fold entrance wrapper (adapted from Motion Primitives InView).
 * Collapses spatial translation cleanly when prefers-reduced-motion is enabled.
 * Never wrap LCP hero imagery or urgent search controls.
 */
export function MotionFadeIn({ children, delay = 0, className }: MotionFadeInProps) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.24, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface MotionDisclosureProps {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Controlled disclosure transition for accordions, filter groups, and progressive details.
 * Snaps cleanly with zero bounce under prefers-reduced-motion.
 */
export function MotionDisclosure({ open, children, className }: MotionDisclosureProps) {
  const reduced = useReducedMotion();

  if (!open) return null;

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className={cn("overflow-hidden", className)}
    >
      {children}
    </motion.div>
  );
}

export interface MotionScaleTapProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Restrained press-feedback wrapper for wishlist hearts and key interactive pills.
 */
export function MotionScaleTap({ children, className }: MotionScaleTapProps) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <span className={cn("inline-flex", className)}>{children}</span>;
  }

  return (
    <motion.span
      whileTap={{ scale: 0.94 }}
      transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
      className={cn("inline-flex", className)}
    >
      {children}
    </motion.span>
  );
}
