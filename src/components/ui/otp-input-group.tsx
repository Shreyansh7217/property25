"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { Spinner } from "./spinner";

export interface OtpInputGroupProps {
  /** Number of OTP digits (default 6 for Property25 SMS/Email verification) */
  length?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (nextCode: string) => void;
  onComplete?: (code: string) => void;
  name?: string;
  id?: string;
  disabled?: boolean;
  loading?: boolean;
  error?: boolean;
  label?: string;
  describedBy?: string;
  className?: string;
}

/**
 * Accessible multi-slot OTP input supporting numeric entry, full-code paste,
 * keyboard arrow/backspace navigation, mobile one-time-code autofill,
 * and fluid 320px-safe responsive columns.
 */
export function OtpInputGroup({
  length = 6,
  value,
  defaultValue = "",
  onValueChange,
  onComplete,
  name,
  id,
  disabled = false,
  loading = false,
  error = false,
  label = "One-time verification code",
  describedBy,
  className,
}: OtpInputGroupProps) {
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = React.useState(
    defaultValue.replace(/\D/g, "").slice(0, length)
  );
  const currentValue = (isControlled ? value : internalValue)
    .replace(/\D/g, "")
    .slice(0, length);

  const inputRefs = React.useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, idx) => currentValue[idx] ?? "");

  const commit = React.useCallback(
    (nextRaw: string) => {
      const cleaned = nextRaw.replace(/\D/g, "").slice(0, length);
      if (!isControlled) {
        setInternalValue(cleaned);
      }
      onValueChange?.(cleaned);
      if (cleaned.length === length) {
        onComplete?.(cleaned);
      }
    },
    [isControlled, length, onComplete, onValueChange]
  );

  const focusSlot = (index: number) => {
    const clamped = Math.max(0, Math.min(length - 1, index));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const handleDigitChange = (index: number, raw: string) => {
    const numeric = raw.replace(/\D/g, "");
    if (!numeric) {
      const nextChars = [...digits];
      nextChars[index] = "";
      commit(nextChars.join(""));
      return;
    }

    // Handle mobile SMS autofill or multi-character input
    if (numeric.length > 1) {
      const nextChars = [...digits];
      for (let offset = 0; offset < numeric.length && index + offset < length; offset += 1) {
        nextChars[index + offset] = numeric[offset] ?? "";
      }
      const joined = nextChars.join("");
      commit(joined);
      focusSlot(Math.min(length - 1, index + numeric.length));
      return;
    }

    const nextChars = [...digits];
    nextChars[index] = numeric[0] ?? "";
    commit(nextChars.join(""));
    if (index < length - 1) {
      focusSlot(index + 1);
    }
  };

  const handleKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace") {
      if (digits[index]) {
        event.preventDefault();
        const nextChars = [...digits];
        nextChars[index] = "";
        commit(nextChars.join(""));
      } else if (index > 0) {
        event.preventDefault();
        const nextChars = [...digits];
        nextChars[index - 1] = "";
        commit(nextChars.join(""));
        focusSlot(index - 1);
      }
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      focusSlot(index - 1);
    } else if (event.key === "ArrowRight" && index < length - 1) {
      event.preventDefault();
      focusSlot(index + 1);
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!pasted) return;
    commit(pasted);
    focusSlot(Math.min(length - 1, pasted.length));
  };

  return (
    <div
      role="group"
      aria-label={label}
      aria-describedby={describedBy}
      aria-busy={loading || undefined}
      className={cn("inline-flex max-w-full flex-col gap-2", className)}
    >
      {name ? <input type="hidden" name={name} value={currentValue} /> : null}
      <div className="flex items-center gap-2.5">
        <div
          className="grid w-full max-w-[312px] gap-2"
          style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 44px))` }}
        >
          {digits.map((digit, index) => (
            <input
              key={index}
              id={index === 0 ? id : undefined}
              ref={(node) => {
                inputRefs.current[index] = node;
              }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              maxLength={length}
              value={digit}
              disabled={disabled || loading}
              aria-label={`Digit ${index + 1} of ${length}`}
              aria-invalid={error || undefined}
              onChange={(event) => handleDigitChange(index, event.target.value)}
              onKeyDown={(event) => handleKeyDown(index, event)}
              onPaste={handlePaste}
              className={cn(
                "h-12 w-full min-w-0 rounded-md border bg-surface text-center font-display text-lg font-bold tabular-nums text-foreground transition-[border-color,box-shadow] duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground",
                error
                  ? "border-destructive bg-destructive/5 focus-visible:ring-destructive"
                  : "border-input hover:border-ring"
              )}
            />
          ))}
        </div>
        {loading ? <Spinner className="size-4 shrink-0 text-primary" /> : null}
      </div>
    </div>
  );
}
