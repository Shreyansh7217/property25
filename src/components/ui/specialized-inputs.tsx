"use client";

import * as React from "react";
import { Eye, EyeOff, IndianRupee, Loader2, Search, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { fieldControlClasses, Input, type InputProps } from "./input";
import { InputGroup, Textarea } from "./field";

export interface PasswordInputProps extends Omit<InputProps, "type"> {
  showLabel?: string;
  hideLabel?: string;
}

export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ showLabel = "Show password", hideLabel = "Hide password", disabled, ...props }, ref) => {
    const [visible, setVisible] = React.useState(false);

    return (
      <InputGroup
        trailing={
          <button
            type="button"
            disabled={disabled}
            aria-label={visible ? hideLabel : showLabel}
            aria-pressed={visible}
            onClick={() => setVisible((prev) => !prev)}
            className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
          >
            {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          </button>
        }
      >
        <Input ref={ref} type={visible ? "text" : "password"} disabled={disabled} {...props} />
      </InputGroup>
    );
  }
);
PasswordInput.displayName = "PasswordInput";

export interface PhoneInputProps extends Omit<InputProps, "type"> {
  countryCode?: string;
}

export const PhoneInput = React.forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ countryCode = "+91", className, ...props }, ref) => (
    <div className="flex min-w-0 items-stretch">
      <span
        aria-hidden="true"
        className="inline-flex h-[var(--control-height)] shrink-0 items-center rounded-l-md border border-r-0 border-input bg-warm px-3 text-sm font-semibold tabular-nums text-foreground"
      >
        {countryCode}
      </span>
      <Input
        ref={ref}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        className={cn("rounded-l-none tabular-nums", className)}
        {...props}
      />
    </div>
  )
);
PhoneInput.displayName = "PhoneInput";

export interface CurrencyInputProps extends Omit<InputProps, "type"> {
  currencyLabel?: string;
}

export const CurrencyInput = React.forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ currencyLabel, className, ...props }, ref) => (
    <InputGroup
      leading={<IndianRupee className="size-4 text-slate-blue-700" aria-hidden="true" />}
      trailing={
        currencyLabel ? (
          <span className="pr-2.5 text-xs font-medium text-muted-foreground">{currencyLabel}</span>
        ) : undefined
      }
    >
      <Input
        ref={ref}
        type="text"
        inputMode="numeric"
        className={cn("tabular-nums", currencyLabel && "pr-16", className)}
        {...props}
      />
    </InputGroup>
  )
);
CurrencyInput.displayName = "CurrencyInput";

export interface AreaInputProps extends Omit<InputProps, "type"> {
  unit?: "sq.ft." | "sq.yd." | "sq.m." | "acres";
}

export const AreaInput = React.forwardRef<HTMLInputElement, AreaInputProps>(
  ({ unit = "sq.ft.", className, ...props }, ref) => (
    <div className="flex min-w-0 items-stretch">
      <Input
        ref={ref}
        type="number"
        inputMode="decimal"
        className={cn("rounded-r-none tabular-nums", className)}
        {...props}
      />
      <span className="inline-flex h-[var(--control-height)] shrink-0 items-center rounded-r-md border border-l-0 border-input bg-surface-muted px-3 text-xs font-semibold text-slate-blue-700">
        {unit}
      </span>
    </div>
  )
);
AreaInput.displayName = "AreaInput";

export interface SearchInputFieldProps extends Omit<InputProps, "type"> {
  loading?: boolean;
  onClear?: () => void;
}

export const SearchInputField = React.forwardRef<HTMLInputElement, SearchInputFieldProps>(
  ({ loading = false, value, onClear, className, disabled, ...props }, ref) => {
    const hasValue = typeof value === "string" ? value.length > 0 : Boolean(value);
    return (
      <InputGroup
        leading={
          loading ? (
            <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
          ) : (
            <Search className="size-4 text-slate-blue-700" aria-hidden="true" />
          )
        }
        trailing={
          hasValue && onClear && !disabled ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={onClear}
              className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : undefined
        }
      >
        <Input
          ref={ref}
          type="search"
          value={value}
          disabled={disabled}
          className={cn(className)}
          {...props}
        />
      </InputGroup>
    );
  }
);
SearchInputField.displayName = "SearchInputField";

export interface TextareaWithCounterProps
  extends React.ComponentPropsWithoutRef<"textarea"> {
  showCount?: boolean;
}

export const TextareaWithCounter = React.forwardRef<
  HTMLTextAreaElement,
  TextareaWithCounterProps
>(({ showCount = true, maxLength, value, defaultValue, onChange, className, ...props }, ref) => {
  const [uncontrolledLen, setUncontrolledLen] = React.useState(
    typeof defaultValue === "string" ? defaultValue.length : 0
  );
  const currentLength =
    typeof value === "string" ? value.length : uncontrolledLen;

  return (
    <div className="min-w-0 space-y-1">
      <Textarea
        ref={ref}
        maxLength={maxLength}
        value={value}
        defaultValue={defaultValue}
        onChange={(event) => {
          if (value === undefined) {
            setUncontrolledLen(event.target.value.length);
          }
          onChange?.(event);
        }}
        className={cn(fieldControlClasses, "min-h-24 resize-y", className)}
        {...props}
      />
      {showCount ? (
        <div className="flex justify-end">
          <span className="text-xs tabular-nums text-muted-foreground">
            {currentLength}
            {maxLength !== undefined ? ` / ${maxLength}` : " characters"}
          </span>
        </div>
      ) : null}
    </div>
  );
});
TextareaWithCounter.displayName = "TextareaWithCounter";
