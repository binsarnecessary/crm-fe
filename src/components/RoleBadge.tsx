import { cn } from "@/lib/cn";
import type { Role } from "@/types";

const roleStyles: Record<Role, string> = {
  ADMIN: "text-primary",
  MANAGER: "text-accent",
  STAFF: "text-muted",
};

const roleLabel: Record<Role, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  STAFF: "Staff",
};

export function RoleBadge({ role }: { role: Role }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full border-[1.5px] border-current px-2.5 py-[2px] text-[10.5px] font-extrabold",
        roleStyles[role]
      )}
    >
      {roleLabel[role]}
    </span>
  );
}
