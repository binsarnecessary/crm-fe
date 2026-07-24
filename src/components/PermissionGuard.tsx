"use client";

import { ReactNode } from "react";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { GlassCard } from "./GlassCard";
import { EmptyState } from "./EmptyState";
import type { Permission } from "@/types";

export function PermissionGuard({
  perm,
  children,
}: {
  perm: Permission | Permission[];
  children: ReactNode;
}) {
  const { hasPermission } = useAuth();
  if (!hasPermission(perm)) {
    return (
      <GlassCard>
        <EmptyState
          title="Access restricted"
          message="You don't have permission to view this page. Contact an administrator if you believe this is a mistake."
          icon={<ShieldAlert />}
        />
      </GlassCard>
    );
  }
  return <>{children}</>;
}
