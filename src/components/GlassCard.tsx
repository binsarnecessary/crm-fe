import { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padded?: boolean;
}

export function GlassCard({
  children,
  className,
  padded = true,
  ...props
}: GlassCardProps) {
  return (
    <div
      className={cn("glass-card", padded && "p-4 sm:p-5", className)}
      {...props}
    >
      {children}
    </div>
  );
}

interface CardHeadProps {
  title: string;
  sub?: string;
  action?: ReactNode;
}

export function CardHead({ title, sub, action }: CardHeadProps) {
  return (
    <div className="mb-3.5 flex items-center justify-between gap-3">
      <div>
        <h3 className="text-[14.5px] font-bold">{title}</h3>
        {sub && <div className="text-[11.5px] text-muted">{sub}</div>}
      </div>
      {action}
    </div>
  );
}
