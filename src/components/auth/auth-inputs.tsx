"use client";

import * as React from "react";
import { Eye, EyeOff, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field as FieldGroup, InputGroup, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";

/**
 * Masks a phone number for verification prompts while preserving country prefix
 * and last 3–4 digits so the user recognizes their destination safely.
 */
export function maskPhoneNumber(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, "");
  if (!cleaned) return "";
  const digits = cleaned.replace(/\D/g, "");
  if (digits.length < 6) return cleaned;
  const lastThree = digits.slice(-3);
  if (cleaned.startsWith("+91") && digits.length === 12) {
    return `+91 ••••• ••${lastThree}`;
  }
  if (/^[6-9]\d{9}$/.test(digits)) {
    return `+91 ••••• ••${lastThree}`;
  }
  const prefix = cleaned.startsWith("+") ? `+${digits.slice(0, 2)} ` : "";
  return `${prefix}••••••${lastThree}`;
}

export function PhoneNumberInput({
  label = "Mobile number",
  name = "phone",
  value,
  onChange,
  required = false,
  autoComplete = "tel",
  placeholder = "+91 98765 43210",
  helperText,
  disabled = false,
  id: providedId,
  className,
}: {
  label?: string;
  name?: string;
  value?: string;
  onChange?: (next: string) => void;
  required?: boolean;
  autoComplete?: string;
  placeholder?: string;
  helperText?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}) {
  const generatedId = React.useId();
  const id = providedId ?? generatedId;
  const helperId = helperText ? `${id}-helper` : undefined;

  const compact = (value ?? "").replace(/[\s()-]/g, "");
  const isTenDigitIndian = /^[6-9]\d{9}$/.test(compact);

  return (
    <FieldGroup className={className}>
      <Label htmlFor={id} className="text-foreground">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-destructive">
            {" "}
            *
          </span>
        ) : null}
      </Label>
      <div className="relative flex items-center">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3 inline-flex items-center gap-1 rounded border border-border/80 bg-warm/80 px-1.5 py-0.5 text-[11px] font-semibold text-slate-blue-700"
        >
          <Phone className="h-3 w-3 text-primary" />
          <span>IN</span>
        </span>
        <Input
          id={id}
          name={name}
          type="tel"
          inputMode="tel"
          required={required}
          disabled={disabled}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange ? (e) => onChange(e.target.value) : undefined}
          placeholder={placeholder}
          aria-describedby={helperId}
          className="h-12 pl-[68px] text-[15px] tabular-nums text-foreground"
        />
      </div>
      {helperText || isTenDigitIndian ? (
        <p id={helperId} className="text-xs leading-5 text-muted-foreground">
          {helperText}
          {isTenDigitIndian ? (
            <span className={cn(helperText && "ml-1.5", "font-medium text-slate-blue-700")}>
              Will normalize to +91 {compact.slice(0, 5)} {compact.slice(5)}
            </span>
          ) : null}
        </p>
      ) : null}
    </FieldGroup>
  );
}

export function PasswordInputField({
  label = "Password",
  name = "password",
  required = true,
  autoComplete = "current-password",
  visible,
  onToggleVisible,
  value,
  onChange,
  placeholder,
  showMinLengthCue = false,
  className,
}: {
  label?: string;
  name?: string;
  required?: boolean;
  autoComplete?: "current-password" | "new-password";
  visible: boolean;
  onToggleVisible: () => void;
  value?: string;
  onChange?: (next: string) => void;
  placeholder?: string;
  showMinLengthCue?: boolean;
  className?: string;
}) {
  const id = React.useId();
  const [localLength, setLocalLength] = React.useState(value?.trim().length ?? 0);
  const effectiveLen = value !== undefined ? value.trim().length : localLength;

  return (
    <FieldGroup className={className}>
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="text-foreground">
          {label}
          {required ? (
            <span aria-hidden="true" className="text-destructive">
              {" "}
              *
            </span>
          ) : null}
        </Label>
        {showMinLengthCue ? (
          <span
            className={cn(
              "font-mono text-[11px] font-medium tabular-nums",
              effectiveLen >= 12 ? "text-success" : "text-muted-foreground"
            )}
          >
            {effectiveLen}/12+ chars
          </span>
        ) : null}
      </div>
      <InputGroup
        trailing={
          <Button
            type="button"
            variant="icon"
            className="size-9 text-slate-blue-700 hover:text-primary"
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            onClick={onToggleVisible}
          >
            {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </Button>
        }
      >
        <Input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          required={required}
          autoComplete={autoComplete}
          value={value}
          placeholder={placeholder}
          onChange={(e) => {
            setLocalLength(e.target.value.trim().length);
            onChange?.(e.target.value);
          }}
          className="h-12 text-[15px] text-foreground"
        />
      </InputGroup>
    </FieldGroup>
  );
}
