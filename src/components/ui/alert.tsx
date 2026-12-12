import type { ComponentPropsWithoutRef } from "react";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const alertTones = {
  info: { icon: Info, classes: "border-info/25 bg-info/5 text-info" },
  success: { icon: CircleCheck, classes: "border-success/25 bg-success/5 text-success" },
  warning: { icon: TriangleAlert, classes: "border-warning/25 bg-warning/5 text-warning" },
  error: { icon: CircleAlert, classes: "border-destructive/25 bg-destructive/5 text-destructive" },
} as const;

interface AlertProps extends Omit<ComponentPropsWithoutRef<"div">, "title"> {
  tone?: keyof typeof alertTones;
  title?: string;
}

export function Alert({ tone = "info", title, className, children, ...props }: AlertProps) {
  const { icon: Icon, classes } = alertTones[tone];

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex items-start gap-3 rounded-lg border px-4 py-3 text-sm", classes, className)}
      {...props}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className="leading-relaxed">{children}</div>
      </div>
    </div>
  );
}
