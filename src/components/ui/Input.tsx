"use client";

import { InputHTMLAttributes, forwardRef, ReactNode } from "react";
import { cn } from "@/lib/cn";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: ReactNode;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, icon, error, ...props }, ref) => {
    return (
      <div className="w-full">
        <div
          className={cn(
            "glass-2 flex items-center gap-2 rounded-control px-3 py-2.5 transition-all",
            "focus-within:ring-2 focus-within:ring-primary/60",
            error && "border-bad/60"
          )}
        >
          {icon && <span className="text-muted [&_svg]:h-4 [&_svg]:w-4">{icon}</span>}
          <input
            ref={ref}
            className={cn(
              "w-full border-none bg-transparent text-[13px] text-text outline-none placeholder:text-muted",
              className
            )}
            {...props}
          />
        </div>
        {error && <p className="mt-1 text-xs font-medium text-bad">{error}</p>}
      </div>
    );
  }
);

Input.displayName = "Input";
