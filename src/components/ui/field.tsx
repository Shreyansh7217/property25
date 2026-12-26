import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { fieldControlClasses, Input, type InputProps } from "./input";

export function Field({ className, ...props }: React.ComponentPropsWithoutRef<"div">) {
  return <div className={cn("min-w-0 space-y-1.5", className)} {...props} />;
}

export function RequiredIndicator({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("ml-0.5 font-semibold text-destructive", className)}>
      *
    </span>
  );
}

export function Label({
  className,
  required,
  children,
  ...props
}: React.ComponentPropsWithoutRef<"label"> & { required?: boolean }) {
  return (
    <label className={cn("block text-sm font-medium text-foreground", className)} {...props}>
      {children}
      {required ? <RequiredIndicator /> : null}
    </label>
  );
}

export function FieldDescription({ className, ...props }: React.ComponentPropsWithoutRef<"p">) {
  return <p className={cn("text-sm leading-snug text-muted-foreground", className)} {...props} />;
}

export function FieldError({ className, ...props }: React.ComponentPropsWithoutRef<"p">) {
  return <p role="alert" className={cn("text-sm font-medium leading-snug text-destructive", className)} {...props} />;
}

export function FieldSuccess({ className, ...props }: React.ComponentPropsWithoutRef<"p">) {
  return <p role="status" className={cn("text-sm font-medium leading-snug text-success", className)} {...props} />;
}

export interface FormFieldProps extends React.ComponentPropsWithoutRef<"div"> {
  id?: string;
  label?: React.ReactNode;
  description?: React.ReactNode;
  error?: React.ReactNode;
  /** Confirmation shown once a value has been validated. Ignored while `error` is set. */
  success?: React.ReactNode;
  required?: boolean;
  children: React.ReactNode;
}

interface FieldControlProps {
  id?: string;
  required?: boolean;
  "aria-describedby"?: string;
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
  "aria-required"?: React.AriaAttributes["aria-required"];
}

/**
 * Composable FormField container providing consistent spacing, accessible label
 * linkage, required indicator, helper description, and alert-role error messaging.
 *
 * When `children` is a single control whose `id` matches the field, its description, error and
 * required state are exposed to assistive technology. Explicit props on the control win.
 */
export function FormField({
  id,
  label,
  description,
  error,
  success,
  required = false,
  className,
  children,
  ...props
}: FormFieldProps) {
  const descriptionId = id && description ? `${id}-description` : undefined;
  const errorId = id && error ? `${id}-error` : undefined;
  const successId = id && success && !error ? `${id}-success` : undefined;
  const describedBy = (error ? [errorId] : [descriptionId, successId]).filter(Boolean).join(" ") || undefined;

  const control =
    id && React.isValidElement<FieldControlProps>(children) && children.props.id === id
      ? React.cloneElement(children, {
          "aria-describedby": children.props["aria-describedby"] ?? describedBy,
          "aria-invalid": children.props["aria-invalid"] ?? (error ? true : undefined),
          "aria-required":
            children.props["aria-required"] ?? (required && !children.props.required ? true : undefined),
        })
      : children;

  return (
    <Field className={className} {...props}>
      {label ? (
        <Label htmlFor={id} required={required}>
          {label}
        </Label>
      ) : null}
      {control}
      {description && !error ? (
        <FieldDescription id={descriptionId}>{description}</FieldDescription>
      ) : null}
      {success && !error ? <FieldSuccess id={successId}>{success}</FieldSuccess> : null}
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </Field>
  );
}

export const FormLabel = Label;
export const FormDescription = FieldDescription;
export const FormError = FieldError;

export function FormControl({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  return <div className={cn("min-w-0", className)} {...props} />;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentPropsWithoutRef<"textarea">>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn(fieldControlClasses, "min-h-24 resize-y", className)} {...props} />
  )
);
Textarea.displayName = "Textarea";

interface InputGroupProps extends React.ComponentPropsWithoutRef<"div"> {
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
}

export function InputGroup({ leading, trailing, children, className, ...props }: InputGroupProps) {
  return (
    <div
      className={cn(
        "relative min-w-0",
        leading && "[&_input]:pl-10",
        trailing && "[&_input]:pr-11",
        className
      )}
      {...props}
    >
      {leading && (
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground" aria-hidden="true">
          {leading}
        </span>
      )}
      {children}
      {trailing && (
        <span className="absolute inset-y-0 right-1 flex items-center text-muted-foreground">
          {trailing}
        </span>
      )}
    </div>
  );
}

export const OtpInput = React.forwardRef<HTMLInputElement, Omit<InputProps, "type" | "autoComplete" | "inputMode">>(
  ({ className, maxLength = 6, ...props }, ref) => (
    <Input
      ref={ref}
      type="text"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={maxLength}
      className={cn("tabular-nums", className)}
      {...props}
    />
  )
);
OtpInput.displayName = "OtpInput";
